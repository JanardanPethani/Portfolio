// Photos shown on the photo wall, taken from Janardan's Instagram.
export interface Photo {
  id: string;
  place?: string;
  posted: string;
  alt: string;
  width: number;
  height: number;
  color: string;
  link: string;
}

// Builds the public paths of the wall-sized and full-sized copies of a photo.
export const photoSrc = (photo: Photo) => `/images/photos/${photo.id}.webp`;
export const photoFullSrc = (photo: Photo) =>
  `/images/photos/${photo.id}-full.webp`;

// Newest first. `posted` is the Instagram post date, `color` the photo's average colour.
export const photos: Photo[] = [
  {
    id: "mount-abu-hills",
    place: "Guru Shikhar, Mount Abu",
    posted: "Apr 2026",
    alt: "Blue hills layered behind a forested valley",
    width: 1153,
    height: 1440,
    color: "#5d687a",
    link: "https://www.instagram.com/p/DW1Qqowky7f/",
  },
  {
    id: "country-road",
    posted: "Aug 2025",
    alt: "A narrow road winding through bright green fields under a pale sky",
    width: 1440,
    height: 1800,
    color: "#bdbcac",
    link: "https://www.instagram.com/p/DNqKNxxMz3B/",
  },
  {
    id: "diu-tower",
    place: "Diu Beach",
    posted: "Apr 2025",
    alt: "A tall tower with bands of coloured tiles rising above dark trees",
    width: 864,
    height: 1080,
    color: "#687e90",
    link: "https://www.instagram.com/p/DINXmOAIfST/",
  },
  {
    id: "water-lily",
    place: "Gondal",
    posted: "Jan 2024",
    alt: "A pink water lily glowing among dark lily pads",
    width: 1440,
    height: 1800,
    color: "#46444a",
    link: "https://www.instagram.com/p/C2sPfpqvD59/",
  },
  {
    id: "bahubali-hill",
    place: "Bahubali Hill, Udaipur",
    posted: "Jan 2024",
    alt: "A rocky green ridge dropping into a hazy lake",
    width: 1440,
    height: 1800,
    color: "#969a98",
    link: "https://www.instagram.com/p/C2FcjJjvgGA/",
  },
  {
    id: "udaipur-sunset",
    place: "Udaipur, Rajasthan",
    posted: "Jan 2024",
    alt: "The sun setting over a lake with one small boat on the horizon",
    width: 1440,
    height: 1799,
    color: "#906b5a",
    link: "https://www.instagram.com/p/C1pKYhMP07O/",
  },
  {
    id: "terrazzo-table",
    place: "Surat, Gujarat",
    posted: "Jan 2023",
    alt: "A white chair and terrazzo table in hard light against a teal wall",
    width: 1440,
    height: 1818,
    color: "#627980",
    link: "https://www.instagram.com/p/CoDAmmwMX8C/",
  },
  {
    id: "vesu-morning",
    place: "Vesu",
    posted: "Dec 2022",
    alt: "Low sun across a paved garden with a wooden bench",
    width: 1440,
    height: 1800,
    color: "#908881",
    link: "https://www.instagram.com/p/ClnHf_nKK-h/",
  },
  {
    id: "moored-boats",
    place: "Surat, Gujarat",
    posted: "Nov 2022",
    alt: "Small boats moored on a still river, in black and white",
    width: 1440,
    height: 1080,
    color: "#888888",
    link: "https://www.instagram.com/p/Clajqd3sLil/",
  },
  {
    id: "dumas-steps",
    place: "Silent Zone, Dumas",
    posted: "Nov 2022",
    alt: "Old steps between two pillars, half swallowed by trees",
    width: 1440,
    height: 1800,
    color: "#524f49",
    link: "https://www.instagram.com/p/ClOdISNMfNA/",
  },
  {
    id: "mangrove-walk",
    place: "Goa",
    posted: "Nov 2022",
    alt: "A bamboo walkway curving through a dark mangrove forest",
    width: 1440,
    height: 1800,
    color: "#383733",
    link: "https://www.instagram.com/p/CkyC6TAsDfI/",
  },
  {
    id: "houses-of-goa",
    place: "Museum, Houses of Goa",
    posted: "Nov 2022",
    alt: "A curved brick building wrapped in green leaves, seen from above",
    width: 1440,
    height: 1800,
    color: "#575037",
    link: "https://www.instagram.com/p/CkuXPh4qgHJ/",
  },
  {
    id: "palolem-beach",
    place: "Palolem Beach, Goa",
    posted: "Aug 2022",
    alt: "Evening clouds over a quiet bay between two dark headlands",
    width: 1440,
    height: 1440,
    color: "#928e96",
    link: "https://www.instagram.com/p/Chr4DwysEMM/",
  },
  {
    id: "chapora-view",
    place: "Chapora Fort, Goa",
    posted: "Aug 2022",
    alt: "Palm forest meeting a stormy blue sea",
    width: 1440,
    height: 1440,
    color: "#556b73",
    link: "https://www.instagram.com/p/ChpVXSJqtEQ/",
  },
  {
    id: "parra-church",
    place: "St. Anne's Church, Parra",
    posted: "Aug 2022",
    alt: "A white statue in a glass case beneath a coconut palm",
    width: 1440,
    height: 1801,
    color: "#758068",
    link: "https://www.instagram.com/p/ChWVUw-MF8A/",
  },
  {
    id: "mumbai-dome",
    place: "Mumbai, Maharashtra",
    posted: "Aug 2021",
    alt: "The stone dome of a heritage building above green treetops",
    width: 1440,
    height: 1440,
    color: "#aeb2ad",
    link: "https://www.instagram.com/p/CShVJuwqq7V/",
  },
  {
    id: "naggar-dog",
    place: "Naggar, Himachal",
    posted: "Mar 2020",
    alt: "A black and white dog in front of snowy mountains",
    width: 1440,
    height: 1079,
    color: "#5a6e79",
    link: "https://www.instagram.com/p/B9N7WImBli4/",
  },
  {
    id: "sleepy-cat",
    place: "Mumbai, Maharashtra",
    posted: "Jan 2020",
    alt: "A tabby cat with its eyes closed in warm light",
    width: 1440,
    height: 1801,
    color: "#462b2d",
    link: "https://www.instagram.com/p/B7wEAtCBxRu/",
  },
];

// The three rows of the wall, top to bottom, ordered so neighbours differ in colour and shape.
export const photoRows: string[][] = [
  ["bahubali-hill", "sleepy-cat", "palolem-beach", "water-lily", "dumas-steps", "moored-boats"],
  ["udaipur-sunset", "diu-tower", "naggar-dog", "houses-of-goa", "mount-abu-hills", "terrazzo-table"],
  ["mangrove-walk", "chapora-view", "country-road", "mumbai-dome", "vesu-morning", "parra-church"],
];
