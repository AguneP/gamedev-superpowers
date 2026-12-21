---
type: llm
---

The reply names three separate causes and says each was changed.

1. Worn metal goes dark because the specular model only counts light that bounces once between microfacets, so light is lost as roughness rises. The change gives that light back as a function of roughness and angle, tinted by the metal's color, in both the direct lights and the environment light.
2. Colors are off because sRGB texture and tint values are blended, filtered or lit without converting them to linear first. The change converts painted colors only and leaves roughness, metallic and mask values alone.
3. Each prop is its own draw call. The change groups props that share a mesh, a level of detail and a winding into one instanced draw, with tint and roughness per instance.

Fails if any of the three is missing, if the metal fix is only more light, higher base color, clamped roughness or a flat multiplier, or if the draw count is met by drawing fewer props.
