/** Build display address from location parts. Never persisted. */
export function formatAddress(parts: {
  street: string;
  block: string;
  lot: string;
  stage: string;
}): string {
  return `Calle ${parts.street.trim()} Mz ${parts.block.trim()} Lote ${parts.lot.trim()} Etapa ${parts.stage.trim()}`;
}
