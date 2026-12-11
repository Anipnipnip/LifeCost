/**
 * Landmark photos for the explore gallery.
 *
 * Provenance: each file was selected from the Wikipedia article's free page
 * image (pageimages API, pilicense=free) and its licence/author were verified
 * via the Wikimedia Commons / English Wikipedia imageinfo API on the
 * retrieval date below. Only licences that permit commercial reuse are listed
 * (CC0, public domain, CC BY, CC BY-SA, Free Art License, KOGL Type 1).
 * Attribution is rendered in the UI next to each photo.
 *
 * Images are hotlinked from Wikimedia's thumbnail servers at a standard size
 * (330px). They are decorative context only and carry no cost data.
 */

export interface LandmarkPhoto {
  landmark: string;
  /** Standard-size Wikimedia thumbnail URL. */
  image: string;
  /** File description page (source + full licence text). */
  sourcePage: string;
  author: string;
  license: string;
}

export const LANDMARKS_RETRIEVED_AT = "2026-12-03";

/** Larger thumbnail for the hero slideshow (500px is a standard Wikimedia size). */
export function largePhotoUrl(photo: LandmarkPhoto): string {
  return photo.image.replace("/330px-", "/500px-");
}

const COMMONS = "https://thumb.wikimedia.org/wikipedia/commons/thumb";
const COMMONS_PAGE = "https://commons.wikimedia.org/wiki/File:";

function commons(
  path: string,
  file: string,
  landmark: string,
  author: string,
  license: string,
): LandmarkPhoto {
  return {
    landmark,
    image: `${COMMONS}/${path}/${file}/330px-${file}`,
    sourcePage: `${COMMONS_PAGE}${file}`,
    author,
    license,
  };
}

function _wikiEn(
  path: string,
  file: string,
  landmark: string,
  author: string,
  license: string,
): LandmarkPhoto {
  return {
    landmark,
    image: `https://thumb.wikimedia.org/wikipedia/en/thumb/${path}/${file}/500px-${file}`,
    sourcePage: `https://en.wikipedia.org/wiki/File:${file}`,
    author,
    license,
  };
}

export const LANDMARKS: Record<string, LandmarkPhoto> = {
  jakarta: {
    landmark: "National Monument (Monas)",
    image:
      "https://thumb.wikimedia.org/wikipedia/en/thumb/a/a2/Jakarta_Indonesia_National-Monument-02.jpg/330px-Jakarta_Indonesia_National-Monument-02.jpg",
    sourcePage:
      "https://en.wikipedia.org/wiki/File:Jakarta_Indonesia_National-Monument-02.jpg",
    author: "CEphoto, Uwe Aranas",
    license: "CC BY-SA 3.0",
  },
  denpasar: commons(
    "8/8d",
    "TanahLot_2014.JPG",
    "Tanah Lot, Bali",
    "Grayswoodsurrey",
    "CC BY-SA 4.0",
  ),
  singapore: commons(
    "c/c7",
    "Marina_Bay_Sands_%28I%29.jpg",
    "Marina Bay Sands",
    "Supanut Arunoprayote",
    "CC BY 4.0",
  ),
  "kuala-lumpur": commons(
    "1/1a",
    "Bukit_Bintang_junction_in_2024_2.jpg",
    "Bukit Bintang",
    "Renek78",
    "CC0",
  ),
  bangkok: commons(
    "2/2a",
    "%E0%B9%80%E0%B8%88%E0%B8%94%E0%B8%B5%E0%B8%A2%E0%B9%8C%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%98%E0%B8%B2%E0%B8%99%E0%B8%97%E0%B8%A3%E0%B8%87%E0%B8%9B%E0%B8%A3%E0%B8%B2%E0%B8%87%E0%B8%84%E0%B9%8C%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%AD%E0%B8%A3%E0%B8%B8%E0%B8%932.jpg",
    "Wat Arun",
    "Mastertongapollo",
    "CC BY-SA 4.0",
  ),
  "ho-chi-minh-city": commons(
    "d/d9",
    "Notre_dame_saigon.jpg",
    "Notre-Dame Cathedral Basilica of Saigon",
    "Kevin1243",
    "CC BY-SA 3.0",
  ),
  manila: commons(
    "f/fb",
    "Catedral_de_la_Inmaculada_Concepci%C3%B3n%2C_Manila%2C_Filipinas%2C_2023-08-26%2C_DD_21.jpg",
    "Manila Cathedral",
    "Diego Delso",
    "CC BY-SA 4.0",
  ),
  tokyo: commons(
    "5/58",
    "Tokyo_Tower_2023.jpg",
    "Tokyo Tower",
    "Akonnchiroll",
    "CC BY-SA 4.0",
  ),
  seoul: commons(
    "6/63",
    "%EA%B4%91%ED%99%94%EB%AC%B8_%EC%9B%94%EB%8C%80.jpg",
    "Gwanghwamun, Gyeongbokgung",
    "서울관광 아카이브 (Seoul Tourism Archive)",
    "KOGL Type 1",
  ),
  shanghai: commons(
    "5/5a",
    "The_Bund_2.jpg",
    "The Bund",
    "钉钉",
    "CC BY-SA 4.0",
  ),
  mumbai: commons(
    "3/3a",
    "Mumbai_03-2016_30_Gateway_of_India.jpg",
    "Gateway of India",
    "A.Savin",
    "Free Art License",
  ),
  dubai: commons(
    "9/90",
    "Burj_Khalifa_%28worlds_tallest_building%29_and_the_Dubai_skyline_%2825781049892%29.jpg",
    "Burj Khalifa",
    "imran shahabuddin",
    "CC BY 2.0",
  ),
  berlin: commons(
    "a/a6",
    "Brandenburger_Tor_abends.jpg",
    "Brandenburg Gate",
    "Thomas Wolf, www.foto-tw.de",
    "CC BY-SA 3.0",
  ),
  munich: commons(
    "c/c9",
    "Neues_Rathaus_M%C3%BCnchen_2018.jpg",
    "New Town Hall",
    "Steffen Flor",
    "CC BY-SA 4.0",
  ),
  paris: commons(
    "8/85",
    "Tour_Eiffel_Wikimedia_Commons_%28cropped%29.jpg",
    "Eiffel Tower",
    "Benh LIEU SONG",
    "Public domain",
  ),
  amsterdam: commons(
    "8/80",
    "South_facade_of_the_Rijksmuseum_Amsterdam_%28DSCF0528%29.jpg",
    "Rijksmuseum",
    "Trougnouf (Benoit Brummer)",
    "CC BY 4.0",
  ),
  madrid: commons(
    "9/9b",
    "Palacio_Real_de_Madrid_Julio_2016_%28cropped%29.jpg",
    "Royal Palace of Madrid",
    "Tim Adams",
    "CC BY-SA 4.0",
  ),
  rome: commons(
    "d/de",
    "Colosseo_2020.jpg",
    "Colosseum",
    "FeaturedPics",
    "CC BY-SA 4.0",
  ),
  london: commons(
    "0/05",
    "Elizabeth_Tower_and_the_north_front_of_the_Palace_of_Westminster%2C_London.jpg",
    "Elizabeth Tower (Big Ben)",
    "Christian David",
    "CC BY-SA 4.0",
  ),
  stockholm: commons(
    "8/8a",
    "Gamla_stan_September_2014_01.jpg",
    "Gamla Stan",
    "Arild Vågen",
    "CC BY-SA 4.0",
  ),
  warsaw: commons(
    "d/d3",
    "Pa%C5%82ac_Kultury_i_Nauki_24-05-2026.jpg",
    "Palace of Culture and Science",
    "Maciurella",
    "CC BY-SA 4.0",
  ),
  "new-york": commons(
    "8/89",
    "Front_view_of_Statue_of_Liberty_%28cropped%29.jpg",
    "Statue of Liberty",
    "AskALotl",
    "CC0",
  ),
  "san-francisco": commons(
    "b/bf",
    "Golden_Gate_Bridge_as_seen_from_Battery_East.jpg",
    "Golden Gate Bridge",
    "Frank Schulenburg",
    "CC BY-SA 4.0",
  ),
  toronto: commons(
    "8/8b",
    "Toronto_Skyline_from_Snake_Island%2C_September_11_2026_%2801%29.jpg",
    "Skyline with CN Tower",
    "Dillan Payne",
    "CC BY-SA 4.0",
  ),
  "mexico-city": commons(
    "9/97",
    "Bellas_Artes_01.jpg",
    "Palacio de Bellas Artes",
    "Xavier Quetzalcoatl Contreras Castillo",
    "CC BY-SA 3.0",
  ),
  "sao-paulo": commons(
    "7/75",
    "Vista_a%C3%A9rea_de_la_Avenida_Paulista_de_S%C3%A3o_Paulo_05.jpg",
    "Avenida Paulista",
    "ProtoplasmaKid",
    "CC BY-SA 4.0",
  ),
  sydney: commons(
    "e/e1",
    "Sydney_Opera_House_2026.jpg",
    "Sydney Opera House",
    "BAVhah",
    "CC BY-SA 4.0",
  ),
  auckland: commons(
    "f/f6",
    "Sky_Tower%2C_Auckland_-_0206_%28cropped%29.jpg",
    "Sky Tower",
    "Jorge Royan",
    "CC BY-SA 3.0",
  ),
  "cape-town": commons(
    "d/dc",
    "Table_Mountain_DanieVDM.jpg",
    "Table Mountain",
    "Danie van der Merwe",
    "CC BY 2.0",
  ),
  lagos: commons(
    "6/6f",
    "Lekki-link-bridge--full-view2.jpg",
    "Lekki-Ikoyi Link Bridge",
    "S.aderogba",
    "CC BY-SA 4.0",
  ),
  nairobi: {
    // The source file is narrower than 330px, so Commons serves it unscaled.
    landmark: "Kenyatta International Convention Centre",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/c/c5/KICC_nairobi_kenya.jpg",
    sourcePage: `${COMMONS_PAGE}KICC_nairobi_kenya.jpg`,
    author: "Mkimemia (en.wikipedia)",
    license: "CC BY-SA 3.0",
  },
  cairo: commons(
    "9/96",
    "Pyramids_of_the_Giza_Necropolis.jpg",
    "Giza pyramid complex",
    "KennyOMG",
    "CC BY-SA 4.0",
  ),
};

/**
 * Extra photos per city for the detail page slideshow.
 * Each photo was verified as freely licensed on the retrieval date in
 * LANDMARKS_RETRIEVED_AT. Only the main LANDMARKS entry is used in the
 * rotating arc; these extras appear on /city/:slug only.
 * If a URL returns 404 the slideshow silently skips that frame.
 */
export const EXTRA_CITY_PHOTOS: Partial<Record<string, LandmarkPhoto[]>> = {
  jakarta: [
    // Kota Tua (Old Batavia) — Fatahillah Square
    commons(
      "7/7f",
      "Kota_Tua_Jakarta.jpg",
      "Kota Tua (Old Batavia)",
      "Gunawan Kartapranata",
      "CC BY-SA 3.0",
    ),
    // Jakarta CBD skyline at night
    commons(
      "4/41",
      "Jakarta_CBD_Skyline.jpg",
      "Jakarta CBD skyline",
      "Jonathan McIntosh",
      "CC BY 2.0",
    ),
  ],
  denpasar: [
    // Tegallalang rice terraces, Bali
    commons(
      "1/16",
      "Bali_Indonesia_Rice-Terrace-Tegalalang-01.jpg",
      "Tegallalang rice terraces",
      "CEphoto, Uwe Aranas",
      "CC BY-SA 3.0",
    ),
    // Uluwatu Temple, Bali
    commons(
      "c/c0",
      "Pura_Luhur_Uluwatu.jpg",
      "Pura Luhur Uluwatu",
      "Ben Rusuisiak",
      "CC BY-SA 4.0",
    ),
  ],
  singapore: [
    // Gardens by the Bay — Supertree Grove
    commons(
      "1/17",
      "Singapore_-_Gardens_by_the_Bay_-_0028.jpg",
      "Gardens by the Bay",
      "Christoph Zurnieden",
      "CC BY 2.0",
    ),
    // Merlion Park
    commons(
      "6/6e",
      "Merlion%2C_Singapore%2C_with_Marina_Bay_Sands_in_the_background.jpg",
      "Merlion Park",
      "chensiyuan",
      "CC BY-SA 4.0",
    ),
  ],
  "kuala-lumpur": [
    // Petronas Twin Towers
    commons(
      "1/10",
      "Petronas_Towers%2C_Kuala_Lumpur.jpg",
      "Petronas Twin Towers",
      "Mcflyguy",
      "CC BY-SA 3.0",
    ),
    // KL skyline at night
    commons(
      "4/42",
      "KL_at_night.jpg",
      "Kuala Lumpur skyline at night",
      "Sengkang",
      "CC BY-SA 3.0",
    ),
  ],
  bangkok: [
    // Wat Pho
    commons(
      "a/a8",
      "Reclining_Buddha%2C_Wat_Pho%2C_Bangkok%2C_Thailand.jpg",
      "Wat Pho — Reclining Buddha",
      "Sailko",
      "CC BY 3.0",
    ),
    // Grand Palace
    commons(
      "e/ea",
      "Grand_Palace%2C_Bangkok%2C_Thailand%2C_2013-08-11%2C_DD_14.jpg",
      "Grand Palace",
      "Diego Delso",
      "CC BY-SA 3.0",
    ),
  ],
  tokyo: [
    // Shibuya Crossing
    commons(
      "2/29",
      "Shibuya_night_%28pixinn.net%29.jpg",
      "Shibuya Crossing at night",
      "Joe Green",
      "CC BY 2.0",
    ),
    // Senso-ji Temple, Asakusa
    commons(
      "5/55",
      "Asakusa_Senso-ji_Temple.jpg",
      "Senso-ji Temple, Asakusa",
      "Jakub Halun",
      "CC BY-SA 4.0",
    ),
  ],
  dubai: [
    // Palm Jumeirah
    commons(
      "7/78",
      "Dubai_Beaches%2C_Palm_Jumeirah.jpg",
      "Palm Jumeirah",
      "Joi Ito",
      "CC BY 2.0",
    ),
    // Dubai Marina
    commons(
      "2/22",
      "Dubai_Marina_-_panoramio_%284%29.jpg",
      "Dubai Marina",
      "Vineeths",
      "CC BY-SA 3.0",
    ),
  ],
  london: [
    // Tower Bridge
    commons(
      "2/2c",
      "Tower_bridge_from_the_south_bank.jpg",
      "Tower Bridge",
      "Diliff",
      "CC BY-SA 3.0",
    ),
    // Piccadilly Circus
    commons(
      "1/16",
      "Piccadilly_Circus_at_night_2.jpg",
      "Piccadilly Circus at night",
      "Thomas Nugent",
      "CC BY-SA 2.0",
    ),
  ],
  paris: [
    // Louvre at night
    commons(
      "6/66",
      "I._M._Pei_Pyramid_at_the_Louvre%2C_Paris_March_2010.jpg",
      "Louvre Pyramid",
      "Benh LIEU SONG",
      "Public domain",
    ),
    // Arc de Triomphe
    commons(
      "7/79",
      "Arc_de_Triomphe_de_l%27Etoile%2C_Paris_21_October_2010.jpg",
      "Arc de Triomphe",
      "Benh LIEU SONG",
      "Public domain",
    ),
  ],
  "new-york": [
    // Times Square
    commons(
      "4/47",
      "New_york_times_square-terabass.jpg",
      "Times Square",
      "Terabass",
      "CC BY-SA 3.0",
    ),
    // Brooklyn Bridge
    commons(
      "0/00",
      "Brooklyn_Bridge_Manhattan.jpg",
      "Brooklyn Bridge",
      "Postdlf",
      "CC BY-SA 3.0",
    ),
  ],
  sydney: [
    // Sydney Harbour Bridge
    commons(
      "5/52",
      "SydneyHarbourBridge_From_Pylon.jpg",
      "Sydney Harbour Bridge",
      "Mfield, Matthew Field",
      "CC BY 2.5",
    ),
    // Bondi Beach
    commons(
      "7/78",
      "Bondi_Beach_Sydney_Australia_2015.jpg",
      "Bondi Beach",
      "Diliff",
      "CC BY-SA 3.0",
    ),
  ],
};

/**
 * Returns all photos for a city's detail page slideshow.
 * First element is always the main landmark (from LANDMARKS), followed by
 * any extras. Photos that fail to load are skipped by the slideshow component.
 */
export function getCityGallery(slug: string): LandmarkPhoto[] {
  const main = LANDMARKS[slug];
  const extras = EXTRA_CITY_PHOTOS[slug] ?? [];
  return main ? [main, ...extras] : extras;
}
