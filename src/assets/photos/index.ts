import type { StaticImageData } from "next/image";
import barcoAtunero from "./barco-atunero.jpg";
import cacao from "./cacao.jpg";
import codigo from "./codigo.jpg";
import mantaPuertoMovil from "./manta-puerto-movil.jpg";
import mantaPuerto from "./manta-puerto.jpg";
import muelleManta from "./muelle-manta.jpg";
import playaMurcielago from "./playa-murcielago.jpg";

export interface Photo {
  readonly image: StaticImageData;
  readonly alt: string;
  readonly title: string;
  readonly author: string;
  readonly license: string;
  readonly licenseUrl: string;
  readonly sourceUrl: string;
}

const BY_2 = { license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" } as const;

// Fotografías con licencia abierta, recortadas o redimensionadas. La página /creditos se arma con este registro.
export const PHOTOS = {
  puerto: {
    image: mantaPuerto,
    alt: "Puerto de Manta con barcos atuneros y grúas, visto desde el mar",
    title: "Wide view of the city of Manta, Ecuador",
    author: "Gordon Leggett",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/w/index.php?curid=124298462",
  },
  muelle: {
    image: muelleManta,
    alt: "Muelle del puerto de Manta con una grúa y un barco pesquero",
    title: "Puerto De Manta",
    author: "D-Stanley",
    ...BY_2,
    sourceUrl: "https://www.flickr.com/photos/79721788@N00/52825530689",
  },
  atunero: {
    image: barcoAtunero,
    alt: "Barco atunero acoderado en el puerto de Manta",
    title: "Tuna Boats",
    author: "Craig Stanfill",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    sourceUrl: "https://www.flickr.com/photos/35331737@N03/49677107933",
  },
  playa: {
    image: playaMurcielago,
    alt: "Playa Murciélago, en Manta, con edificios al fondo",
    title: "Manta Ec playa Murciélago",
    author: "Cayambe",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/w/index.php?curid=13799373",
  },
  codigo: {
    image: codigo,
    alt: "Computadora portátil con código en la pantalla",
    title: "Coding",
    author: "Semtrio",
    ...BY_2,
    sourceUrl: "https://www.flickr.com/photos/163837264@N07/43368152754",
  },
  cacao: {
    image: cacao,
    alt: "Mazorcas y granos de cacao",
    title: "Fresh Cacao from São Tomé & Príncipe",
    author: "EverJean",
    ...BY_2,
    sourceUrl: "https://www.flickr.com/photos/61532128@N00/4859216391",
  },
} as const satisfies Readonly<Record<string, Photo>>;

// Recorte vertical de PHOTOS.puerto para pantallas angostas.
export const PUERTO_MOVIL = mantaPuertoMovil;
