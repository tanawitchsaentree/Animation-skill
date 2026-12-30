# Asset handoff

## Choosing an asset path

| Need | Starting point |
| --- | --- |
| Rigged person or animal visible in multiple shots | Reuse a licensed rigged model and its clips. Check silhouette, scale, and contact in the real shot. |
| User already has a suitable model | Request the known local path or use the attached file. A textured GLB with skin and clips is the fast path for the Three.js pipeline. |
| Mixamo or other standalone mocap | Keep the original FBX and convert or retarget once. Preserve source time and root motion when the action depends on translation. |
| Simple set prop, shoreline, or custom contact | Build a parametric object or shot-specific correction. If it recurs, give it stable inputs, a credit record when applicable, and a documented sample scene. |
| Important near-camera model with no suitable source | Build or adapt a hero asset when the story requires its specific design. Reuse the resulting rig and materials across later shots. |

Store geometry and motion as files. Give later agents a short manifest with ID, local path relative to the project, license and source, unit scale, forward direction, rig family, available clips, and in-place or root-motion status. Include render entry points and a sample clip name rather than embedding meshes, keys or frame data into prompts. Link assets that must remain in the user’s workspace and archive only assets whose redistribution terms allow it.

## Hand off a scene

Include a fact sheet, record-ready narration, scene layout, named attention targets, per-shot blocking, transitions, and reusable actor/prop entry points. Name the must-see action in the first frames and the last frames of every shot. For a shore, test water read, shoreline curvature, depth, and where the ground changes under the feet. For a reaction, test who notices first, where each person looks, which foot carries weight, and what moves after contact.
