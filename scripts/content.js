// Site content: contact, videos, setlist, photos.

export const CONTACT = {
  email: 'maracuya.groupe@gmail.com',
  subject: 'Demande de date – Maracuya',
  bodyLines: [
    'Bonjour Maracuya,',
    '',
    "Date de l'événement : ",
    'Lieu (ville) : ',
    "Type d'événement : ",
    "Nombre d'invités (environ) : ",
    'Formule envisagée : ',
    'Téléphone (facultatif) : ',
    '',
    'Message : ',
  ],
};

export const VIDEOS = {
  live: {
    id: '16tOXlTmISQ',
    title: 'Live complet',
  },
  wholeLotta: {
    id: 'vUbJl8cQj6U',
    title: 'Whole Lotta Love',
  },
};

export const SETLIST = [
  { time: '01:38', title: 'Le Brio', artist: 'Big Soul' },
  { time: '04:39', title: 'La Grange', artist: 'ZZ Top' },
  { time: '12:20', title: 'Johnny B. Goode', artist: 'Chuck Berry' },
  { time: '15:22', title: 'Daniela', artist: 'Les Elmer Food Beat' },
  { time: '20:22', title: "Ça c'est vraiment toi", artist: 'Téléphone' },
  { time: '22:38', title: 'Un homme pressé', artist: 'Noir Désir' },
  { time: '26:26', title: 'Medley', artist: '' },
  { time: '29:50', title: 'Are You Gonna Be My Girl', artist: 'Jet' },
  { time: '34:53', title: 'Song 2', artist: 'Blur' },
  { time: '37:39', title: 'Black Betty', artist: 'Ram Jam' },
  { time: '41:20', title: "I'm Shipping Up to Boston", artist: 'Dropkick Murphys' },
  { time: '48:30', title: 'Toxicity', artist: 'System of a Down' },
  { time: '53:00', title: 'Killing in the Name', artist: 'Rage Against the Machine' },
  { time: '59:30', title: 'T.N.T.', artist: 'AC/DC' },
  { time: '01:04:34', title: 'Antisocial', artist: 'Trust' },
];


export const PHOTOS = [
  { src: 'assets/photos/01-cedric-chant.webp', thumb: 'assets/photos/thumbs/01-cedric-chant.webp', alt: "Cédric, guitariste et chanteur, chante à pleine voix sous un projecteur rouge", size: 'big' },
  { src: 'assets/photos/02-mariage-bras-leves.webp', thumb: 'assets/photos/thumbs/02-mariage-bras-leves.webp', alt: "Mariage : les invités lèvent les bras devant le groupe" },
  { src: 'assets/photos/03-axel-batterie.webp', thumb: 'assets/photos/thumbs/03-axel-batterie.webp', alt: "Axel, le batteur, tout sourire derrière ses fûts" },
  { src: 'assets/photos/04-cedric-guitare.webp', thumb: 'assets/photos/thumbs/04-cedric-guitare.webp', alt: "Cédric à la guitare, en noir et blanc", size: 'tall' },
  { src: 'assets/photos/05-groupe-scene.webp', thumb: 'assets/photos/thumbs/05-groupe-scene.webp', alt: "Le groupe sur scène sous la banderole Maracuya et les faisceaux de lumière" },
  { src: 'assets/photos/06-cedric-emeric-noir-blanc.webp', thumb: 'assets/photos/thumbs/06-cedric-emeric-noir-blanc.webp', alt: "Cédric et Emeric sur scène, en noir et blanc", size: 'big' },
  { src: 'assets/photos/07-mariage-chant.webp', thumb: 'assets/photos/thumbs/07-mariage-chant.webp', alt: "Mariage : des invités chantent au micro avec le groupe" },
  { src: 'assets/photos/08-emeric-plein-air.webp', thumb: 'assets/photos/thumbs/08-emeric-plein-air.webp', alt: "Emeric, le bassiste, tête renversée sur une scène en plein air" },
  { src: 'assets/photos/09-yohan-batterie.webp', thumb: 'assets/photos/thumbs/09-yohan-batterie.webp', alt: "Yohan, le batteur, derrière ses fûts sous les projecteurs", size: 'tall' },
  { src: 'assets/photos/10-sacha-banderole.webp', thumb: 'assets/photos/thumbs/10-sacha-banderole.webp', alt: "Sacha à la guitare devant la banderole Maracuya, dans la fumée", size: 'big' },
  { src: 'assets/photos/11-groupe-lumieres-bleues.webp', thumb: 'assets/photos/thumbs/11-groupe-lumieres-bleues.webp', alt: "Le groupe au complet sous des projecteurs bleus" },
  { src: 'assets/photos/12-cedric-emeric-yohan-coulisses.webp', thumb: 'assets/photos/thumbs/12-cedric-emeric-yohan-coulisses.webp', alt: "Cédric, Emeric et Yohan en lunettes de soleil, en coulisses", size: 'wide' },
];

// Quote configurator, with the prices of the previous site; the server recomputes the price from the ids.
export const QUOTE = {
  formules: [
    {
      id: 'musiciens',
      name: 'Musiciens uniquement',
      price: 1000,
      desc: 'Le groupe joue, vous gérez le son. Idéal si vous avez déjà un ingénieur du son et le matériel sur place.',
      features: ['Ambiance de folie', "Jusqu'à 2h30 de prestation"],
    },
    {
      id: 'son',
      name: 'Musiciens + Son',
      price: 1700,
      desc: 'La formule clef en main pour une qualité sonore professionnelle.',
      features: ['Ingénieur du son', 'Matériel son pro', "Jusqu'à 2h30 de prestation"],
    },
    {
      id: 'son-lumieres',
      name: 'Musiciens + Son + Lumières',
      price: 2300,
      desc: "L'expérience concert, pour un show digne d'un festival.",
      features: ['Ingénieur du son', 'Ingénieur lumière', 'Matériel son & lumière pro', "Jusqu'à 2h30 de prestation"],
    },
  ],
  formations: [
    {
      id: 'double',
      name: 'Double voix',
      supplement: 250,
      badge: 'Le spectacle le plus complet',
      desc: "Deux chanteurs pour encore plus d'énergie sur scène : harmonies vocales, duos emblématiques et un répertoire encore plus riche (5 musiciens).",
    },
    {
      id: 'simple',
      name: 'Simple voix',
      supplement: 0,
      desc: 'Formation standard : 4 musiciens, chant/guitare, guitare, basse, batterie.',
    },
  ],
  options: [
    {
      id: 'dj',
      type: 'quantity',
      name: 'Ajouter un DJ',
      hint: 'Prolongez la soirée après le concert',
      unitPrice: 200,
      unit: 'heure',
      unitPlural: 'heures',
      min: 1,
      max: 4,
      defaultQty: 2,
      detailLabel: 'Durée souhaitée',
    },
  ],
};
