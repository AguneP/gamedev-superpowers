# Trim sheets

Also called: trim sheet, trim texture, tileable strips, atlas, Sunset Overdrive.

One texture of tileable strips textures a whole building. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/trim-sheets/

## Symptoms

- too many materials and textures
- texture memory over budget
- seams every time a strip repeats
- mip bleeding between strips

## Use it when

For architecture, vehicles, sci-fi panels and any kit made of long, repeated profiles. It pairs naturally with modular kits and with a fixed texel density, and it suits large worlds built by small teams.

## Not when

Do not use trims for organic, unique hero assets (characters, sculpted rocks) whose surface does not repeat. Avoid them when a project has very few, very close-up assets that deserve unique texturing.

## Targets and checks

Count materials and texture memory for a representative building before and after; the trim version should use one or two materials. Fly the camera along long pieces and check for seams at every tile. View mip levels 3–5 and confirm strips do not bleed into neighbors. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Design the trim sheet first: fixed strip heights in a power-of-two layout, each strip tileable horizontally, with matching albedo, normal and roughness. Model pieces so their UVs run along one strip with U unbounded (tile) and V inside the strip, at the project texel density. Keep one or two shared materials per kit. Add variation with vertex color, decals and a small set of unique hero textures.

- **Unity:** Share one material per trim sheet, so copies of the same piece can be drawn together (GPU Resident Drawer) and textures are switched less often; set texture Wrap Mode U to Repeat and keep padding between strips for mips.
- **Unreal:** Use one master material with the trim textures and material instances for tint; set Address X to Wrap and check for strips that bleed with the Mip Level selector in the Texture Editor.
- **Godot:** Share one StandardMaterial3D, enable texture repeat, and leave padding rows between strips so lower mips do not mix them.

## Traps

Strips that do not tile, leaving a seam every repeat. Mixing pieces at different densities so the same brick is two sizes on one wall. Packing strips with no padding, so mips bleed one strip into the next. Using trims for everything until the city looks copy-pasted.

## In VR

Trim-sheet geometry close to the player reveals missing bevels; use the sheet's beveled normals and keep strip density high for surfaces within arm's reach.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Ultimate Trim: Texturing Techniques of Sunset Overdrive](https://gdcvault.com/play/1022323/The-Ultimate-Trim-Texturing-Techniques) (Morten Olsen (Insomniac Games), GDC 2015). A standard trim layout, a UV script and beveled normals used across an open-world city.
- [Trimsheets](https://www.beyondextent.com/deep-dives/trimsheets) (Beyond Extent, deep dive). How trim sheets are laid out, modeled against and combined with decals.
- [Texels Per Meter](https://cryengine.com/docs/static/engines/cryengine-5/categories/23756816/pages/52199429) (Crytek, CRYENGINE 5 docs). The density target trims must match so pieces line up.
- [UVs](https://docs.blender.org/manual/en/latest/modeling/meshes/uv/index.html) (Blender, manual). Tools for snapping UV strips onto a sheet.
