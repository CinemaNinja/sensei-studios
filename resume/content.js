/* Resume copy. Edit this file.
   The scroll page and the PDF download both read RESUME.
   The wording is the Tesla resume, word for word. Do not reword it here.

   Text can be a plain string, or a list of pieces when part of a line
   is bold (b), italic (i), or a link (href). */

const RESUME = {
  name: "Daniel Kelly Brown",
  titles: ["Video Editor", "Cinematographer", "Creative Technologist"],
  contact: [
    { label: "Colorado" },
    { label: "(303) 709-8647", href: "tel:+13037098647" },
    { label: "brown@senseistudios.com", href: "mailto:brown@senseistudios.com" },
    { label: "senseistudios.com", href: "https://senseistudios.com/" },
    { label: "youtube.com/@DanielKellyBrown", href: "https://youtube.com/@DanielKellyBrown" }
  ],
  pdfName: "Daniel-Kelly-Brown-Resume.pdf",
  footer: "Daniel Kelly Brown | Resume",

  summaryTitle: "Summary",
  summary:
    "End-to-end video editor, cinematographer, and post-production finisher with 20+ years of experience operating both as a lean solo production unit and as a commercial crew member. Regularly deploys simultaneous multi-camera, motion-control timelapse, and multi-drone setups on live, unrepeatable shoots. Specializes in 3- and 4-axis motion-control robotics, FAA-certified aerial and FPV cinematography, action sports, 3D product visualization, and local AI-assisted image/video workflows. Creator of a 100TB 4K/8K commercial footage library (75,000+ licensed downloads) with a proven record of taking complex technical shoots from field capture through color, sound, VFX, and final master.",

  skillsTitle: "Technical Skills & Equipment",
  skillsHead: ["Category", "Tools, Systems & Capabilities"],
  skills: [
    {
      label: "Post-Production & 3D",
      value: "Adobe Premiere Pro, After Effects, Photoshop, Illustrator, Lightroom, Media Encoder, Cinema 4D, Blender"
    },
    {
      label: "Cameras & Rigging",
      value: "Own Sony FX3, Sony A7R III, Insta360 X5, GoPro Mission1, DJI RS3 Pro; 10+ years owning/operating RED digital cameras"
    },
    {
      label: "Motion Control",
      value: "2x eMotimo Spectrum 4-axis motion-control setups"
    },
    {
      label: "Aerial & FPV",
      value: ["DJI Mavic 3 Cine, DJI Avata FPV; ", { t: "FAA Part 107 Certified", b: true }, " (13+ years)"]
    },
    {
      label: "Tracking Vehicle",
      value: "Tracking vehicle operations (driver, arm/crane operator)"
    },
    {
      label: "Compute",
      value: "Custom-built dual-RTX 4090 PC, fully kitted M5 MacBook Pro"
    },
    {
      label: "CNC",
      value: "Own and built multiple CNC machines that I design and create art and products with."
    }
  ],

  rosterTitle: "Selected Brand & Client Roster",
  roster: [
    {
      label: "Automotive, Aerospace & Industrial:",
      items: "Ford, Kia, Jeep, Airstream, Boeing, Kiewit, Quanta"
    },
    {
      label: "Action Sports, Outdoor & Broadcast:",
      items: "Red Bull, X Games, Discovery Channel, Outside TV, Black Diamond, Marmot, Spyder, Smartwool, Aspen Snowmass, CMH Heli-Skiing, Eagle Pass Heli Skiing, Silverton Mountain, Camp 4 Collective"
    },
    {
      label: "Entertainment, Luxury & Commercial:",
      items: "Red Rocks, Christie’s, Douglas Elliman, f-stop, AeroGarden, Netflix"
    }
  ],

  experienceTitle: "Experience",
  workLabel: "Selected Work:",
  experience: [
    {
      role: "Cinematographer & Editor",
      org: "Nova Sky Stories",
      meta: "Contract | 2023 – Present",
      bullets: [
        "Capture multi-angle night cinema and deliver public-facing recap edits for high-profile drone light shows over Aspen and Aspen Snowmass."
      ],
      work: [
        { label: "July 4th Aspen Drone Light Show", href: "https://www.youtube.com/watch?v=eme6HuPjlTY" },
        { label: "Aspen Snowmass Nova Show", href: "https://www.youtube.com/watch?v=1R3K2FiUpmY" }
      ]
    },
    {
      role: "Aerial & Multi-Cam Operator / Editor",
      org: "HireUAV Pro",
      meta: "Contract | 2023 – Present",
      bullets: [
        "Shoot simultaneous multi-camera timelapses and multi-drone aerial coverage, delivering rapid-turnaround edits for large-scale synchronized drone light shows, including Boeing (Huntington Beach), Hollywood Forever, Six Flags, Xfinity, and Coachella."
      ],
      work: [
        { label: "HireUAV Pro Drone Light Show", href: "https://www.youtube.com/watch?v=aHpeGxorw4c&t=2s" }
      ]
    },
    {
      role: "Camera Car Driver & Arm/Crane Operator",
      org: "Blackwing ASL",
      orgHref: "https://blackwingasl.com/",
      meta: "Contract | 2020 – Present",
      bullets: [
        "Operate camera car arm/crane and drive tracking vehicles for commercial and automotive productions."
      ]
    },
    {
      role: "Action-Sports Cinematographer & Editor",
      org: "Outside TV",
      meta: "Contract | 2018 – 2023",
      bullets: [
        "Produced stop-motion and timelapse films to help promote the company.",
        "Provided instrumental feedback for the company to help evolve its hardware.",
        "Filmed and edited their how-to videos."
      ]
    },
    {
      role: "Lead Commercial Cinematographer",
      org: "The Public Works",
      orgHref: "https://www.thepublicworks.biz/",
      meta: "Contract | 2012 – Present",
      bullets: [
        "Primary camera operator for agency and client video productions featured across The Public Works portfolio, including second-unit cinematography (dogsled unit) for a national Jeep X Games commercial."
      ]
    },
    {
      role: "Product Filmmaker & Motion-Control Specialist",
      org: "eMotimo",
      meta: "Contract | 2010 – 2020",
      bullets: [
        "Produced stop-motion and timelapse films to help promote the company",
        "Provided instrumental feedback for the company to help evolve its hardware.",
        "Filmed and edited their how-to videos"
      ]
    },
    {
      role: "Cinematographer, Drone Operator & Editor",
      org: "Kiewit",
      orgHref: "https://www.kiewit.com/",
      meta: "Contract | 2013 – 2016",
      bullets: [
        "Shot video, aerial drone, and time-lapse footage and handled editing and motion graphics across Kiewit’s largest U.S. job sites."
      ],
      work: [
        { label: "Kiewit Project Reel", href: "https://vimeo.com/151038035/21169c5dab" }
      ]
    },
    {
      role: "Director of Photography & Time-Lapse Editor",
      org: "AeroGarden",
      meta: "Contract | 2005 – 2007",
      bullets: [
        [
          "Conceived, shot, and edited ",
          { t: "AeroGarden vs. Dirt", i: true },
          ", a split-frame hydroponic vs. soil growth time-lapse that generated 300,000+ organic views and served as the primary visual asset driving the company’s initial funding round (later acquired by Miracle-Gro)."
        ],
        [
          "Sequenced HD growth time-lapse plates in After Effects for ",
          { t: "AeroGarden in Action", i: true },
          "."
        ]
      ],
      work: [
        { label: "AeroGarden vs. Dirt", href: "https://www.youtube.com/watch?v=zS5NwRSr6Mc" },
        { label: "AeroGarden in Action", href: "https://vimeo.com/5250642" }
      ]
    },
    {
      role: "Founder, Director of Photography & Lead Editor",
      org: "Sensei Studios",
      orgHref: "https://senseistudios.com/",
      meta: "Colorado | 2004 – Present",
      bullets: []
    }
  ],

  creditsTitle: "Selected Credits & Recognition",
  credits: [
    [
      { t: "Vimeo Staff Picks:", b: true },
      " Awarded two Vimeo Staff Picks for short films shot and edited (",
      { t: "Film 1", href: "https://vimeo.com/75660130" },
      " | ",
      { t: "Film 2", href: "https://vimeo.com/5273209" },
      ")."
    ],
    [
      { t: "Banff Mountain Film Festival:", b: true },
      " Honorable Mention & Global Tour Screening (2005)."
    ],
    [
      { t: "Discovery Channel:", b: true },
      " Broadcast stock footage and time-lapse contributor."
    ]
  ],

  educationTitle: "Education",
  education: [
    {
      school: "University of Colorado Boulder",
      time: "2000 – 2005",
      detail: "Technology, Arts, and Media (2002 – 2005) | Coursework in Digital Art, BFA Program (2000)"
    }
  ],

  referencesTitle: "References",
  referencesHead: ["Name & Company", "Contact"],
  references: [
    {
      name: "Martin Codd, Nova Sky Stories",
      phone: "(347) 446-5618",
      phoneHref: "tel:+13474465618",
      email: ""
    },
    {
      name: "Graham Hill, HireUAV Pro",
      phone: "(630) 800-0400",
      phoneHref: "tel:+16308000400",
      email: "Graham@hireuavpro.com"
    },
    {
      name: "Jon Firestone, Blackwing ASL",
      phone: "(303) 358-1145",
      phoneHref: "tel:+13033581145",
      email: "dp@jonfirestone.com"
    },
    {
      name: "David Butkus, Outside TV",
      phone: "(203) 520-1766",
      phoneHref: "tel:+12035201766",
      email: "dbutkus@outsidetv.com"
    },
    {
      name: "Mike Arzt, The Public Works",
      phone: "(303) 810-1012",
      phoneHref: "tel:+13038101012",
      email: "Mike@thepublicworks.biz"
    },
    {
      name: "John Thompson, AeroGarden",
      phone: "(303) 903-0407",
      phoneHref: "tel:+13039030407",
      email: "john@fruition-labs.com"
    },
    {
      name: "Brian [Last Name], eMotimo",
      phone: "(415) 684-8162",
      phoneHref: "tel:+14156848162",
      email: "brian@emotimo.com"
    }
  ],

  /* Photos are on the page only. The PDF is text. */
  hero: {
    src: "/assets/about/about-waterfall.webp",
    alt: "Daniel Kelly Brown filming on location with a cinema camera"
  },
  field: [
    {
      src: "/assets/about/about-stars.webp",
      alt: "Night motion-control shoot under a star-filled alpine sky"
    },
    {
      src: "/assets/about/about-river.webp",
      alt: "Daniel Kelly Brown standing in a river with a cinema camera on a tripod"
    },
    {
      src: "/assets/about/about-sled.webp",
      alt: "Camera operator on a wooden dogsled with a cinema camera in snow"
    },
    {
      src: "/assets/about/about-unity.webp",
      alt: "Cinematographer with a ski camera rig filming at a mountain overlook"
    }
  ]
};
