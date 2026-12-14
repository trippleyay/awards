export const ART = ["/art/star.png", "/art/slab.png", "/art/gem.png"] as const;
export const artFor = (index: number) => ART[index % ART.length] ?? ART[0];
