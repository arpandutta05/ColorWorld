# Dutta Colour World

A local-first React paint planner for Achinta Dutta's shop. See [setup](SETUP.md), [architecture](ARCHITECTURE.md) and [credits](THIRD_PARTY.md).

Open Colour Visualizer and upload a room, take a photo or use the sample. Tap within a wall to select connected pixels. Lower tolerance near similar colours. Use Polygon and Close polygon for precise architectural edges, Brush to extend, and Erase to protect objects. Add a surface for each wall or ceiling. Select its name to edit it and tick others for group painting. Save each camera angle separately before replacing the photo or leaving the editor. Use Print / PDF and choose Save as PDF in the browser.

## Release limits

* No licensed full Berger feed or commercially cleared architectural segmentation model is bundled. The 280 demo colours and palette suggestions are independent digital examples. Check physical samples. Selection is interactive, with local foreground protection for Brush and Polygon. Check the mask for missed objects.

Search by family, shade name, HEX or code in either catalogue. Tap tolerance controls how far selection can spread across changes in brightness, colour and local contrast. Adjust it and choose Refine last tap to repeat the most recent tap with the new threshold. Outline marks the current surface. Show mask adds a cyan tint. Painted and image exports omit these guides.
* The sample has a heuristic starting mask. Inspect edges before export. Editing uses browser Canvas on the main thread. Large masks can be slow. Pan mode uses native scrolling. Photos are resized for editing.
* English is the full interface. Bengali and Hindi cover navigation and key actions. Advanced tools and information pages remain English.
* No server, accounts or online inbox. Configure business details before inviting enquiries. This build stores projects only on the current browser. Physical camera and iOS/Android testing remain necessary.

