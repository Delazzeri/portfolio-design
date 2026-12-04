/**
 * Caneta 3D mostrada ao dar zoom no porta-canetas (zoom/PenView.tsx).
 *
 * PENDENTE: o Eduardo vai enviar o modelo 3D (.glb/.gltf) da caneta que ele
 * desenhou. Enquanto `modelUrl` for null, aparece uma caneta 3D genérica.
 * Coloque o arquivo em public/pen/ e aponte aqui (ex.: "/pen/caneta.glb").
 */
export const pen = {
  title: "Caneta de exemplo",
  modelUrl: null as string | null,
};
