/** Build display address from location parts. Never persisted. */
export function formatAddress(parts: {
  street: string;
  block: string;
  lot: string;
  stage: string;
}): string {
  const segments: string[] = [];
  const street = parts.street.trim();
  const block = parts.block.trim();
  const lot = parts.lot.trim();
  const stage = parts.stage.trim();

  if (street) segments.push(`Calle ${street}`);
  if (block) segments.push(`Mz ${block}`);
  if (lot) segments.push(`Lote ${lot}`);
  if (stage) segments.push(`Etapa ${stage}`);

  return segments.length > 0 ? segments.join(" ") : "Sin dirección";
}
