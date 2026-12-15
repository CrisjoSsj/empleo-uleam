import { PHOTOS, type Photo } from "@/assets/photos";
import type { Company } from "@/shared/domain/types";

// Foto que ambienta una vacante según el sector de la empresa; no es una foto de la empresa (son ficticias).
const PHOTO_BY_SECTOR: Readonly<Record<string, Photo>> = {
  "Pesca y acuacultura": PHOTOS.atunero,
  "Industria alimentaria": PHOTOS.atunero,
  "Agricultura y agroexportación": PHOTOS.cacao,
  "Turismo y hotelería": PHOTOS.playa,
  "Tecnología y software": PHOTOS.codigo,
  "Logística y transporte": PHOTOS.muelle,
};

export function sectorPhoto(company: Company | undefined): Photo {
  const sector = company?.sectors.find((item) => PHOTO_BY_SECTOR[item]);
  return (sector && PHOTO_BY_SECTOR[sector]) || PHOTOS.puerto;
}
