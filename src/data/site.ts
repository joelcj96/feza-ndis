export type NavItem = {
  href: string;
  label: string;
};

export type Service = {
  key: string;
  name: string;
  icon: "personal-care" | "community" | "transport" | "household";
  shortDescription: string;
  description: string;
  features: string[];
  image: string;
  imageAlt: string;
};

export type SupportPhoto = {
  src: string;
  alt: string;
};

export type TrustBadge = {
  title: string;
  description: string;
};

export type WhyChooseUsItem = {
  title: string;
  description: string;
  icon: "clock" | "shield" | "spark";
};

export type Testimonial = {
  quote: string;
  source: string;
};

export const navigation: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact" },
  { href: "/referral", label: "Referral Form" },
  { href: "/portal/login", label: "Portal" },
];

export const services: Service[] = [
  {
    key: "personal-care",
    name: "Personal Care",
    icon: "personal-care",
    shortDescription:
      "Respectful day-to-day assistance that protects dignity, comfort, and confidence.",
    description:
      "We provide person-centred support with daily routines, grooming, mobility, and wellbeing so participants can feel secure and in control at home.",
    features: [
      "Morning and evening routine support",
      "Mobility and transfer assistance",
      "Medication reminders and wellbeing check-ins",
    ],
    image: "/images/photos/service-personal-care.webp",
    imageAlt:
      "A caregiver providing attentive personal care support in a bright home environment.",
  },
  {
    key: "community",
    name: "Community Participation",
    icon: "community",
    shortDescription:
      "Meaningful support for building confidence, connection, and independence in the community.",
    description:
      "Our team helps participants engage with social, recreational, and skill-building opportunities that align with their goals and routines.",
    features: [
      "Social outings and activities",
      "Confidence-building in public settings",
      "Goal-focused support planning",
    ],
    image: "/images/photos/service-community-support.webp",
    imageAlt:
      "A friendly support worker and wheelchair user reading together outdoors during a community activity.",
  },
  {
    key: "transport",
    name: "Transport Assistance",
    icon: "transport",
    shortDescription:
      "Reliable, safe transport for appointments, programs, and everyday commitments.",
    description:
      "We make travel simpler by helping participants get to essential appointments, community activities, education, and personal errands on time and with less stress.",
    features: [
      "Medical and allied health appointments",
      "Community access and social visits",
      "Errands, shopping, and routine travel",
    ],
    image: "/images/photos/service-transport-assistance.webp",
    imageAlt:
      "A caregiver assisting a wheelchair user outdoors while traveling through the community.",
  },
  {
    key: "household",
    name: "Household Support",
    icon: "household",
    shortDescription:
      "Practical home support that creates calmer routines and safer living spaces.",
    description:
      "We assist with essential household tasks so participants can maintain a clean, organised, and comfortable environment without losing independence.",
    features: [
      "Light cleaning and home organisation",
      "Meal preparation support",
      "Laundry and routine household tasks",
    ],
    image: "/images/photos/service-household-support.webp",
    imageAlt:
      "A caregiver and client preparing food together in a bright, modern kitchen.",
  },
];

export const supportPhotography: { hero: SupportPhoto; about: SupportPhoto } = {
  hero: {
    src: "/images/photos/hero-support.webp",
    alt: "A caregiver and wheelchair user sharing a warm, collaborative moment indoors with coffee and a laptop.",
  },
  about: {
    src: "/images/photos/about-support.webp",
    alt: "A support worker assisting a client in a bright living room with a calm, professional approach.",
  },
};

export const trustBadges: TrustBadge[] = [
  {
    title: "NDIS practice aligned",
    description:
      "Support is shaped around participant dignity, respectful communication, and person-centred care expectations.",
  },
  {
    title: "Participant-first planning",
    description:
      "Care is built around goals, routines, family communication, and choices that make sense in daily life.",
  },
  {
    title: "Melbourne-based response",
    description:
      "Local support and clear follow-up help families, participants, and referrers feel informed and supported.",
  },
];

export const whyChooseUsItems: WhyChooseUsItem[] = [
  {
    title: "7+ years experience",
    description:
      "More than seven years of practical disability support means FEZA understands the importance of consistency, communication, and professionalism.",
    icon: "clock",
  },
  {
    title: "Reliable staff",
    description:
      "Families need dependable support workers who show up prepared, communicate clearly, and follow through on agreed routines.",
    icon: "shield",
  },
  {
    title: "Compassionate care",
    description:
      "Support is delivered with warmth, dignity, and respect so participants can feel comfortable, safe, and confident.",
    icon: "spark",
  },
];

export const highlights = [
  {
    title: "Trusted support",
    description:
      "Consistent, respectful care shaped around each participant's routine, preferences, and goals.",
  },
  {
    title: "Melbourne-based team",
    description:
      "Local knowledge and responsive communication for participants, families, and coordinators across Melbourne.",
  },
  {
    title: "7+ years of experience",
    description:
      "A steady track record of professional NDIS support focused on reliability and long-term outcomes.",
  },
];

export const metrics = [
  { value: "7+", label: "Years supporting NDIS participants" },
  { value: "Melbourne", label: "Local service coverage" },
  { value: "Person-centred", label: "Support approach" },
];

export const values = [
  {
    title: "Respect",
    description:
      "We deliver support with dignity, privacy, and clear communication at every step.",
  },
  {
    title: "Reliability",
    description:
      "Families and coordinators need consistency. We show up prepared, responsive, and accountable.",
  },
  {
    title: "Independence",
    description:
      "Our role is to strengthen capability and confidence, not take control away from participants.",
  },
  {
    title: "Partnership",
    description:
      "We work closely with participants, families, and referrers to keep support aligned and practical.",
  },
];

export const feedbackThemes = [
  {
    title: "Calm, respectful communication",
    quote:
      "Participants and families value feeling heard, informed, and supported without pressure.",
  },
  {
    title: "Dependable day-to-day support",
    quote:
      "Reliable attendance and steady routines help build trust over time.",
  },
  {
    title: "Support that builds confidence",
    quote:
      "The focus stays on helping people do more with confidence, not less.",
  },
];

export const testimonials: Testimonial[] = [
  {
    quote:
      "FEZA's support feels calm, organised, and respectful from the first conversation through to day-to-day care.",
    source: "Representative family perspective",
  },
  {
    quote:
      "The difference is the reliability. Communication stays clear, staff feel dependable, and follow-up happens when expected.",
    source: "Representative referral partner perspective",
  },
  {
    quote:
      "The tone feels warm and professional, with genuine focus on independence, dignity, and participant comfort.",
    source: "Representative participant support perspective",
  },
];

export const contactDetails = [
  {
    label: "Email",
    value: "fezandis@gmail.com",
    href: "mailto:fezandis@gmail.com",
  },
  {
    label: "Phone",
    value: "+6046775859443",
    href: "tel:+6046775859443",
  },
  {
    label: "Location",
    value: "Melbourne, Victoria",
    href: null,
  },
];

export const companyStory = [
  "FEZA Disability Services was created to offer dependable, respectful NDIS support that feels personal, responsive, and grounded in real day-to-day needs.",
  "Over more than seven years, we have supported participants and families across Melbourne with practical care, community access, and tailored assistance that protects dignity while building independence.",
  "Our approach is simple: listen carefully, communicate clearly, and provide support that fits the person rather than forcing the person to fit the service.",
];