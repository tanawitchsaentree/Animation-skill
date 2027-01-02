import hashlib,json,os,subprocess
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
bin=Path('../../bear-chase/node_modules/.bin')
def run(program,*args):
    return subprocess.check_output([bin/program,'-v','error',*args])
def probe(f,*args):
    return json.loads(run('ffprobe','-of','json',*args,f))
def sha(f):return hashlib.sha256(Path(f).read_bytes()).hexdigest()
assert sha('.film-continuity.json')==sha('../Snow-Wolves/.film-continuity.json')
assembly=[]
total=0
for name in 'ABCDEFG':
    f=Path('out')/name/'cut.mp4'
    spec=json.loads(Path(name+'.json').read_text())
    frames=round(30*((spec['edit']['out']-spec['edit']['in'])/30))
    shot=probe(f,'-show_streams')['streams'][0]
    assert int(shot['nb_frames'])==frames
    for review,image in [('look','still.png'),('motion','proof.mp4')]:
        form=json.loads((f.parent/(review+'.json')).read_text())
        assert form['decision']=='pass' and form['media']==sha(f.parent/image)
    assembly.append(f"file '{name}/cut.mp4'\nduration {frames/30:.9f}\n")
    total+=frames
assert total==1650
Path('out/cuts.txt').write_text(''.join(assembly))
target=Path('Moose-Fall.mp4')
tmp=Path('out/master.mp4')
run('ffmpeg','-y','-f','concat','-safe','0','-i','out/cuts.txt','-i','out/mix.wav','-i','Moose-Fall.th.srt',
    '-map','0:v:0','-map','1:a:0','-map','2:s:0','-vf','ass=out/ink.ass','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-c:s','mov_text',
    '-metadata','title=ถ้ามูสพุ่งใส่ ให้รีบวิ่งเข้าที่กำบัง','-metadata:s:a:0','language=tha','-metadata:s:s:0','language=tha',
    '-metadata:s:s:0','handler_name=ไทย','-disposition:s:0','0','-movflags','+faststart','-t','55',tmp)
def inspect(f):
    infos=probe(f,'-show_streams','-show_format')
    video,audio,subs=infos['streams']
    assert (video['width'],video['height'],video['codec_name'],video['avg_frame_rate'])==(720,1280,'h264','30/1')
    assert int(video['nb_frames'])==total
    assert audio['codec_name']=='aac' and audio['channels']==2 and abs(float(audio['duration'])-55)<.04
    assert subs['codec_name']=='mov_text' and subs['tags']['language']=='tha'
    pts=sorted(float(p['pts_time']) for p in probe(f,'-select_streams','v','-show_entries','packet=pts_time')['packets'])
    max_error=max(abs(t-i/30) for i,t in enumerate(pts))
    assert len(pts)==total and max_error<.00001,max_error
    md5=run('ffmpeg','-xerror','-i',f,'-map','0:v:0','-f','framemd5','-').decode().splitlines()
    hashes=[line.split(',')[-1] for line in md5 if line and not line.startswith('#')]
    assert len(hashes)==total
    run('ffmpeg','-xerror','-i',f,'-map','0:a','-f','null','-')
    duplicates=[i for i in range(1,total) if hashes[i]==hashes[i-1]]
    result=dict(duration=infos['format']['duration'],frames=total,timestamp_error=max_error,duplicate_frames=duplicates,video=video['duration'],audio=audio['duration'],subtitle=subs['tags']['language'],sha256=sha(f))
    print(result)
    Path('checks.json').write_text(json.dumps(result,indent=2))
inspect(tmp)
tmp.replace(target)
