import type { DemoChannel } from "@/contracts";
import type { SiteProfile } from "@/outreach/types";
import { shortName } from "./demoStyle";

/**
 * The industry playbook: the agent a business needs follows from what it is, so a demo can be
 * written without AI. Each sub-industry has its agent and a few scripts with blanks; the blanks are
 * filled only from the business's own site (services named on it, its street addresses, its booking
 * page). Nothing is invented: no prices, staff names or opening hours. Times offered in a chat are
 * illustrative openings, like any demo.
 */

type Slots = {
  short: string;
  owns: string;
  /** Two services named on their site, or the two every business of this type offers. */
  service: string;
  service2: string;
  /** " at our Yonge St location", or "" when the site lists no address. */
  at: string;
  place: string | null;
  place2: string | null;
  city: string | null;
};
type Line = { from: "customer" | "agent"; text: string; link?: true };
type Script = { story: (s: Slots) => string; lines: (s: Slots) => Line[] };
export type AgentBrief = { name: string; role: string; summary: string; jobs: string[]; knows: string[]; hands_off: string[]; channels: string[] };

type Archetype = {
  key: string;
  label: string;
  icp: number;
  /** Matched against the CRM category, the site's vertical, the name and the first part of the site text. */
  match: RegExp;
  channel: DemoChannel;
  role: string;
  summary: string;
  jobs: string[];
  hands_off: string[];
  /** [pattern on their site, how the agent says it]. Only services found on the site are used. */
  services: [RegExp, string][];
  /** What every business of this type offers, used when the site names nothing specific. */
  defaults: [string, string];
  /** Their page to send in the chat, in order of preference, and what the link card says. */
  link: { path: RegExp; title: string };
  scripts: Script[];
};

const BOOK = /\/(book|booking|appointments?|schedule|reserve|consult)/i;

const ARCHETYPES: Archetype[] = [
  // ---- 1 · Appointment-based local services ------------------------------------------------
  {
    key: "dental", label: "Dental clinic", icp: 1, channel: "imessage",
    match: /\b(dental|dentist|dentistry|orthodont|endodont|periodont|smile|teeth)/i,
    role: "Front Desk", summary: "Books, moves and confirms patient appointments by text, day or night.",
    jobs: ["Books cleanings, check-ups and new-patient exams", "Moves and cancels appointments", "Answers questions about treatments from your site", "Fits in urgent visits for pain or a broken tooth"],
    hands_off: ["Clinical questions and diagnosis", "Insurance disputes", "Complaints"],
    services: [[/invisalign/i, "an Invisalign consult"], [/whitening/i, "teeth whitening"], [/implant/i, "an implant consult"], [/emergenc/i, "an emergency visit"], [/hygien|cleaning/i, "a cleaning"], [/veneer/i, "a veneers consult"], [/root canal|endodont/i, "a root canal consult"], [/child|kids|pediatric/i, "a kids' check-up"]],
    defaults: ["a cleaning", "a new-patient exam"],
    link: { path: BOOK, title: "Book your visit" },
    scripts: [
      {
        story: (s) => `A new patient texts to book ${s.service} and ${s.owns} front desk finds a time${s.place ? ` at ${s.place}` : ""} and confirms it.`,
        lines: (s) => [
          { from: "customer", text: `Hi! I'm new to the area. Can I book ${s.service}?` },
          { from: "agent", text: `Welcome! Happy to get you in${s.at}. I have Tuesday at 9:30 or Thursday at 4:15. Which works better?` },
          { from: "customer", text: "Thursday at 4:15 please" },
          { from: "agent", text: `You're booked for Thursday at 4:15. I'll text you a reminder the day before. Your new-patient forms are here, so you can skip the clipboard:` },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Perfect, thank you!" },
        ],
      },
      {
        story: (s) => `A patient with a chipped tooth texts after hours and ${s.owns} front desk books the first opening${s.place ? ` at ${s.place}` : ""}.`,
        lines: (s) => [
          { from: "customer", text: "Hi, I chipped a front tooth at dinner. Can anyone see me soon?" },
          { from: "agent", text: `Sorry, that's no fun. Are you in any pain, or is it mostly how it looks?` },
          { from: "customer", text: "Not much pain, just looks bad" },
          { from: "agent", text: `Got it. I can get you in tomorrow at 8:30${s.at}, before most people start work. Want it?` },
          { from: "customer", text: "Yes please" },
          { from: "agent", text: "Booked for tomorrow at 8:30. If it starts hurting tonight, text me here and I'll flag it for the team." },
        ],
      },
    ],
  },
  {
    key: "medspa", label: "Med spa and aesthetics", icp: 1, channel: "imessage",
    match: /\b(med ?spa|aesthetic|botox|filler|laser|injectable|skin clinic|dermal|facial)/i,
    role: "Front Desk", summary: "Answers treatment questions and books consultations by text.",
    jobs: ["Books consultations and treatments", "Answers questions about treatments from your site", "Sends prep and aftercare instructions", "Fills last-minute openings"],
    hands_off: ["Medical suitability questions", "Pricing exceptions", "Complaints"],
    services: [[/botox|neurotox/i, "Botox"], [/filler/i, "fillers"], [/laser hair/i, "laser hair removal"], [/hydrafacial/i, "a HydraFacial"], [/microneedl/i, "microneedling"], [/chemical peel|peel/i, "a peel"], [/facial/i, "a facial"]],
    defaults: ["a consultation", "a treatment"],
    link: { path: BOOK, title: "Book a consultation" },
    scripts: [
      {
        story: (s) => `A first-timer asks about ${s.service} and ${s.owns} front desk explains the first visit and books a consultation.`,
        lines: (s) => [
          { from: "customer", text: `Hi! I've never had ${s.service} before. How does the first visit work?` },
          { from: "agent", text: `Hi! The first visit starts with a short consultation, so you can ask anything and the provider can plan what's right for you. No pressure to book the treatment that day.` },
          { from: "customer", text: "That sounds good. Anything Friday?" },
          { from: "agent", text: `Friday I have 11:00 or 3:30${s.at}. Which would you like?` },
          { from: "customer", text: "3:30" },
          { from: "agent", text: "You're booked for Friday at 3:30. Here's what to know before you come in:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },
  {
    key: "salon", label: "Hair salon and barber", icp: 1, channel: "imessage",
    match: /\b(salon|barber|haircut|hair studio|blowout|colou?rist|stylist)/i,
    role: "Front Desk", summary: "Books cuts and colour by text and keeps the chairs full.",
    jobs: ["Books, moves and cancels appointments", "Matches clients with the right stylist", "Sends reminders", "Fills cancellations from the waitlist"],
    hands_off: ["Colour corrections", "Complaints"],
    services: [[/balayage/i, "balayage"], [/colou?r/i, "colour"], [/blowout|blow dry/i, "a blowout"], [/beard/i, "a beard trim"], [/extension/i, "extensions"], [/haircut|cut/i, "a cut"]],
    defaults: ["a cut", "colour"],
    link: { path: BOOK, title: "Book online" },
    scripts: [
      {
        story: (s) => `A client asks for ${s.service} this week and ${s.owns} front desk finds a slot and books it.`,
        lines: (s) => [
          { from: "customer", text: `Hey! Any openings for ${s.service} this week?` },
          { from: "agent", text: `Hey! Yes. Wednesday at 6 or Saturday at 10${s.at}. Which suits you?` },
          { from: "customer", text: "Saturday at 10!" },
          { from: "agent", text: "Done, you're in for Saturday at 10. If anything changes, just text me here and I'll move it." },
          { from: "customer", text: "Amazing thanks" },
        ],
      },
    ],
  },
  {
    key: "beauty", label: "Nails, brows and lashes", icp: 1, channel: "imessage",
    match: /\b(nails?|manicure|pedicure|brows?|lash|lashes|waxing|threading|beauty bar)/i,
    role: "Front Desk", summary: "Books beauty appointments by text and fills last-minute openings.",
    jobs: ["Books appointments", "Answers questions about services", "Sends reminders", "Fills cancellations"],
    hands_off: ["Allergy or reaction questions", "Complaints"],
    services: [[/gel/i, "a gel manicure"], [/pedicure/i, "a pedicure"], [/manicure/i, "a manicure"], [/lash lift/i, "a lash lift"], [/lash/i, "lash extensions"], [/brow lamination/i, "brow lamination"], [/brow/i, "a brow shape"], [/wax/i, "waxing"]],
    defaults: ["an appointment", "a touch-up"],
    link: { path: BOOK, title: "Book online" },
    scripts: [
      {
        story: (s) => `A client wants ${s.service} before the weekend and ${s.owns} front desk books the last opening.`,
        lines: (s) => [
          { from: "customer", text: `Hi! Can I get ${s.service} before Saturday?` },
          { from: "agent", text: `Hi! I just had a Friday 5:15 open up${s.at}. Want it?` },
          { from: "customer", text: "Yes please!" },
          { from: "agent", text: "Booked for Friday at 5:15. I'll text you a reminder Friday morning." },
          { from: "customer", text: "You're a lifesaver" },
        ],
      },
    ],
  },
  {
    key: "physio", label: "Physio, chiro and massage", icp: 1, channel: "imessage",
    match: /\b(physio|physiotherap|chiropract|massage therap|rmt|osteopath|rehab|sports injury)/i,
    role: "Front Desk", summary: "Books assessments and follow-ups by text and answers coverage questions.",
    jobs: ["Books first assessments and follow-ups", "Matches patients with the right practitioner", "Answers questions about direct billing", "Sends intake forms ahead of the visit"],
    hands_off: ["Clinical advice", "Insurance disputes"],
    services: [[/physio/i, "physiotherapy"], [/chiropract/i, "a chiropractic adjustment"], [/massage/i, "a massage"], [/acupunct/i, "acupuncture"], [/pelvic/i, "pelvic floor physio"], [/concussion/i, "concussion care"]],
    defaults: ["an initial assessment", "a follow-up"],
    link: { path: BOOK, title: "Book your session" },
    scripts: [
      {
        story: (s) => `Someone with a sore back texts to book ${s.service} and ${s.owns} front desk books the assessment${s.place ? ` at ${s.place}` : ""}.`,
        lines: (s) => [
          { from: "customer", text: `Hi, I hurt my back lifting this weekend. Can I book ${s.service}?` },
          { from: "agent", text: "Sorry to hear that. Your first visit is an assessment so they can find what's going on and build a plan." },
          { from: "agent", text: `I have tomorrow at 7:45am or Thursday at 5:30pm${s.at}. Which works?` },
          { from: "customer", text: "Tomorrow morning" },
          { from: "agent", text: "Booked for tomorrow at 7:45. Please fill in your intake form before you come so you get the full time with your therapist:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },
  {
    key: "fitness", label: "Gym and fitness studio", icp: 1, channel: "imessage",
    match: /\b(gym|fitness|yoga|pilates|crossfit|spin|cycling studio|bootcamp|martial arts|boxing|personal train|barre|climbing|padel)/i,
    role: "Front Desk", summary: "Answers new members by text, books first classes and keeps the schedule full.",
    jobs: ["Books first classes and trials", "Answers questions about classes and memberships", "Manages waitlists", "Follows up after a first visit"],
    hands_off: ["Billing changes", "Injury questions"],
    services: [[/hot yoga/i, "hot yoga"], [/yoga/i, "yoga"], [/reformer/i, "reformer Pilates"], [/pilates/i, "Pilates"], [/spin|cycle/i, "spin"], [/boxing/i, "boxing"], [/personal train/i, "personal training"], [/padel/i, "padel"], [/climb/i, "climbing"]],
    defaults: ["a first class", "a class"],
    link: { path: /\/(schedule|classes|book|timetable|trial|intro)/i, title: "Class schedule" },
    scripts: [
      {
        story: (s) => `A first-timer asks about ${s.service} and ${s.owns} front desk books their first class and tells them what to bring.`,
        lines: (s) => [
          { from: "customer", text: `Hi! I've never done ${s.service}. Is there a class for beginners?` },
          { from: "agent", text: `Totally, lots of people start that way. Tomorrow at 6:30pm is a great first one${s.at}. Want me to save you a spot?` },
          { from: "customer", text: "Yes! What should I bring?" },
          { from: "agent", text: "Water and comfortable clothes. Come 10 minutes early so the coach can show you around. You're booked:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "See you tomorrow!" },
        ],
      },
    ],
  },
  {
    key: "vet", label: "Veterinary clinic", icp: 1, channel: "imessage",
    match: /\b(veterinar|vet clinic|animal hospital|pet clinic|vet\b|grooming)/i,
    role: "Front Desk", summary: "Books visits and answers pet owners by text, and flags emergencies.",
    jobs: ["Books wellness visits and vaccines", "Registers new patients", "Answers questions about services", "Flags urgent cases to the team right away"],
    hands_off: ["Medical advice", "Emergencies (sends them to call)"],
    services: [[/vaccin/i, "vaccines"], [/dental/i, "a dental check"], [/spay|neuter/i, "a spay or neuter consult"], [/groom/i, "grooming"], [/wellness/i, "a wellness exam"], [/puppy|kitten/i, "a puppy or kitten visit"]],
    defaults: ["a wellness exam", "vaccines"],
    link: { path: BOOK, title: "Book a visit" },
    scripts: [
      {
        story: (s) => `A new puppy owner texts to become a client and ${s.owns} front desk books the first visit and says what to bring.`,
        lines: (s) => [
          { from: "customer", text: "Hi! We just got a puppy. Are you taking new patients?" },
          { from: "agent", text: `Congratulations! Yes we are. I can book ${s.service} for Wednesday at 10 or Saturday at 9${s.at}.` },
          { from: "customer", text: "Saturday at 9 works" },
          { from: "agent", text: "You're booked. Please bring any records from the breeder or shelter, and register here before you come:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Thank you so much" },
        ],
      },
    ],
  },
  {
    key: "clinic", label: "Medical and wellness clinic", icp: 1, channel: "imessage",
    match: /\b(clinic|medical|health centre|health center|family practice|optometr|eye care|dermatolog|naturopath|counsell?ing|therap(y|ist)|psycholog|wellness)/i,
    role: "Front Desk", summary: "Books appointments and answers patients' practical questions by text.",
    jobs: ["Books and moves appointments", "Answers practical questions (what to bring, parking, forms)", "Sends intake forms", "Manages the cancellation list"],
    hands_off: ["Medical advice", "Prescriptions", "Results"],
    services: [[/eye exam|optometr/i, "an eye exam"], [/physical|check-?up/i, "a check-up"], [/counsell?ing|therap/i, "a first session"], [/naturopath/i, "a naturopathic visit"], [/skin|dermatolog/i, "a skin check"]],
    defaults: ["an appointment", "a follow-up"],
    link: { path: BOOK, title: "Book an appointment" },
    scripts: [
      {
        story: (s) => `A patient texts to book ${s.service} and ${s.owns} front desk books it and sends the forms.`,
        lines: (s) => [
          { from: "customer", text: `Hi, I'd like to book ${s.service}. Is there anything next week?` },
          { from: "agent", text: `Hi! Next week I have Monday at 2:00 or Wednesday at 11:30${s.at}. Which works for you?` },
          { from: "customer", text: "Wednesday please" },
          { from: "agent", text: "Booked for Wednesday at 11:30. Your intake form is here, so the visit can start right on time:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Great, thanks" },
        ],
      },
    ],
  },

  // ---- 2 · Home services ----------------------------------------------------------------------
  {
    key: "plumbing", label: "Plumbing, heating and cooling", icp: 2, channel: "sms",
    match: /\b(plumb|hvac|heating|furnace|air condition|boiler|water heater|drain)/i,
    role: "Dispatch", summary: "Takes new jobs by text, gets the details and books the visit.",
    jobs: ["Takes job details and the address", "Books the first visit", "Sends on-the-way texts", "Flags emergencies to the on-call tech"],
    hands_off: ["Quotes on big jobs", "Emergencies (rings the on-call tech)"],
    services: [[/furnace/i, "a furnace"], [/water heater/i, "a water heater"], [/air condition|\bac\b/i, "the AC"], [/drain/i, "a drain"], [/boiler/i, "a boiler"], [/leak/i, "a leak"]],
    defaults: ["a leak", "a repair"],
    link: { path: /\/(book|schedule|service|contact)/i, title: "Your booking" },
    scripts: [
      {
        story: (s) => `A homeowner texts about ${s.service} after hours and ${s.owns} dispatch gets the details and books the first visit.`,
        lines: (s) => [
          { from: "customer", text: `Hi, can someone come look at ${s.service}? It's been acting up since last night.` },
          { from: "agent", text: `Hi, this is ${s.short}. Sorry about that. What's the address, and is anything leaking or unsafe right now?` },
          { from: "customer", text: "42 Elm St. Nothing dangerous, just not working right" },
          { from: "agent", text: "Thanks. I can get a technician to you tomorrow between 9 and 11, or Thursday after 1. Which is better?" },
          { from: "customer", text: "Tomorrow morning" },
          { from: "agent", text: "Booked for tomorrow, 9 to 11. You'll get a text when the tech is on the way." },
        ],
      },
    ],
  },
  {
    key: "cleaning", label: "Cleaning services", icp: 2, channel: "sms",
    match: /\b(cleaning|cleaners|maid|janitorial|carpet clean|window clean|pressure wash)/i,
    role: "Bookings", summary: "Quotes and books cleans by text.",
    jobs: ["Collects home size and what needs doing", "Books cleans", "Handles reschedules", "Sends reminders"],
    hands_off: ["Custom commercial quotes", "Complaints and damage claims"],
    services: [[/deep clean/i, "a deep clean"], [/move-?out|move-?in/i, "a move-out clean"], [/carpet/i, "a carpet clean"], [/window/i, "window cleaning"], [/office|commercial/i, "an office clean"]],
    defaults: ["a clean", "a deep clean"],
    link: { path: /\/(book|quote|schedule)/i, title: "Book a clean" },
    scripts: [
      {
        story: (s) => `Someone moving out texts for ${s.service} and ${s.owns} bookings agent gets the details and books it.`,
        lines: (s) => [
          { from: "customer", text: `Hi! Do you do ${s.service}? I'm moving out at the end of the month.` },
          { from: "agent", text: "We do! How many bedrooms and bathrooms, and is it a house or an apartment?" },
          { from: "customer", text: "2 bed 1 bath apartment" },
          { from: "agent", text: "Perfect. I can book the 30th in the morning or the 31st after noon. Which works?" },
          { from: "customer", text: "30th morning" },
          { from: "agent", text: "You're booked for the 30th in the morning. Here are the details and what to leave out for the team:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },
  {
    key: "landscaping", label: "Landscaping and outdoor", icp: 2, channel: "sms",
    match: /\b(landscap|lawn|garden|snow removal|tree service|arborist|irrigation|hardscap|pool)\b/i,
    role: "Dispatch", summary: "Takes estimate requests by text and books site visits.",
    jobs: ["Collects the address and what they want done", "Books estimate visits", "Answers service-area questions", "Follows up on estimates"],
    hands_off: ["Final quotes", "Contracts"],
    services: [[/snow/i, "snow removal"], [/lawn|mow/i, "lawn care"], [/tree|arborist/i, "tree work"], [/interlock|patio|hardscap/i, "a patio"], [/irrigation|sprinkler/i, "irrigation"], [/pool/i, "pool service"]],
    defaults: ["an estimate", "regular maintenance"],
    link: { path: /\/(quote|estimate|contact|book)/i, title: "Request an estimate" },
    scripts: [
      {
        story: (s) => `A homeowner asks about ${s.service} and ${s.owns} dispatch books an estimate visit.`,
        lines: (s) => [
          { from: "customer", text: `Hi, are you taking new clients for ${s.service}?` },
          { from: "agent", text: `Hi, this is ${s.short}. We are. What's the address, and what are you hoping to get done?` },
          { from: "customer", text: "18 Birch Rd. Want to get the backyard sorted before summer" },
          { from: "agent", text: "Love it. Someone can come take a look Tuesday at 4 or Saturday at 10. Which suits you?" },
          { from: "customer", text: "Saturday" },
          { from: "agent", text: "Booked for Saturday at 10. They'll walk the yard with you and send the estimate after." },
        ],
      },
    ],
  },
  {
    key: "trades", label: "Renovation and trades", icp: 2, channel: "sms",
    match: /\b(renovat|construct|contractor|roof|electric|paint|flooring|kitchen|bathroom|basement|handyman|moving|movers|pest|locksmith|garage door|window|siding|deck|fence)/i,
    role: "Dispatch", summary: "Answers new job requests by text and books the estimate.",
    jobs: ["Collects job details and photos", "Books estimate visits", "Answers service-area questions", "Follows up on open estimates"],
    hands_off: ["Final quotes", "Change orders"],
    services: [[/roof/i, "a roof"], [/kitchen/i, "a kitchen"], [/bathroom/i, "a bathroom"], [/basement/i, "a basement"], [/electric/i, "electrical work"], [/paint/i, "painting"], [/floor/i, "flooring"], [/mov(e|ing|ers)/i, "a move"], [/pest/i, "pest control"]],
    defaults: ["a project", "an estimate"],
    link: { path: /\/(quote|estimate|contact|book)/i, title: "Request an estimate" },
    scripts: [
      {
        story: (s) => `A homeowner texts about ${s.service} and ${s.owns} dispatch gets the details and books an estimate.`,
        lines: (s) => [
          { from: "customer", text: `Hi! Looking to get ${s.service} done this spring. Do you have availability?` },
          { from: "agent", text: `Hi, this is ${s.short}. We do. What's the address, and can you send a photo or two of what you have now?` },
          { from: "customer", text: "Sure, 7 Oak Ave. Sending now" },
          { from: "agent", text: "Got them, thanks. I can book an estimate Wednesday at 5 or Friday at 8am. Which works?" },
          { from: "customer", text: "Friday 8" },
          { from: "agent", text: "Booked for Friday at 8. You'll get a text the evening before to confirm." },
        ],
      },
    ],
  },

  // ---- 3 · E-commerce ------------------------------------------------------------------------
  {
    key: "fashion", label: "Fashion and apparel", icp: 3, channel: "imessage",
    match: /\b(apparel|fashion|clothing|wear|jewel|shoes|footwear|accessor|boutique)/i,
    role: "Support", summary: "Answers shoppers by text: orders, sizing, returns and restocks.",
    jobs: ["Sends order tracking", "Starts returns and exchanges", "Answers sizing and fit questions", "Lets shoppers know about restocks"],
    hands_off: ["Damaged orders", "Refund exceptions"],
    services: [[/dress/i, "the dress"], [/jacket|coat/i, "the jacket"], [/sneaker|shoe/i, "the sneakers"], [/denim|jean/i, "the jeans"], [/ring|necklace|jewel/i, "the necklace"]],
    defaults: ["my order", "a different size"],
    link: { path: /\/(track|orders?|account|returns?)/i, title: "Track your order" },
    scripts: [
      {
        story: (s) => `A shopper asks where their order is and ${s.owns} support agent sends tracking and sets up a size exchange.`,
        lines: (s) => [
          { from: "customer", text: "Hey! Where's my order? Haven't seen a shipping update" },
          { from: "agent", text: "Hi! It shipped yesterday and it's on track for Thursday. Here's the tracking:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: `Amazing. If ${s.service === "my order" ? "it" : s.service} doesn't fit can I swap the size?` },
          { from: "agent", text: "Of course. Reply here when it arrives and I'll send you a free exchange label." },
          { from: "customer", text: "Perfect, thanks!" },
        ],
      },
    ],
  },
  {
    key: "beautyshop", label: "Beauty and personal care brand", icp: 3, channel: "imessage",
    match: /\b(skincare|skin care|cosmetic|makeup|beauty|haircare|fragrance|serum|personal care)/i,
    role: "Support", summary: "Answers shoppers by text: product questions, orders and subscriptions.",
    jobs: ["Recommends products from your catalog", "Sends order tracking", "Manages subscriptions", "Starts returns"],
    hands_off: ["Reactions and allergies", "Refund exceptions"],
    services: [[/serum/i, "the serum"], [/moisturi[sz]er/i, "the moisturizer"], [/cleanser/i, "the cleanser"], [/sunscreen|spf/i, "the SPF"], [/shampoo/i, "the shampoo"]],
    defaults: ["the bestseller", "my subscription"],
    link: { path: /\/(shop|products?|collections?)/i, title: "Shop" },
    scripts: [
      {
        story: (s) => `A shopper asks which product suits them and ${s.owns} support agent recommends one and moves their subscription.`,
        lines: (s) => [
          { from: "customer", text: `Hi! Is ${s.service} okay for sensitive skin?` },
          { from: "agent", text: "Hi! It's a good fit for most sensitive skin types, but patch-test it on your inner arm first. Here it is:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Thanks! Also can I push my next delivery a week?" },
          { from: "agent", text: "Done. Your next delivery now ships a week later. Anything else?" },
          { from: "customer", text: "That's all!" },
        ],
      },
    ],
  },
  {
    key: "foodshop", label: "Food and drink brand", icp: 3, channel: "imessage",
    match: /\b(coffee|tea|snack|chocolate|beverage|drinks?|wine|spirits|brewery|bakery|food and beverage|meal kit|supplement)\b/i,
    role: "Support", summary: "Answers customers by text: orders, subscriptions and wholesale questions.",
    jobs: ["Sends order tracking", "Manages subscriptions", "Answers product and ingredient questions", "Routes wholesale inquiries"],
    hands_off: ["Allergy questions", "Damaged shipments"],
    services: [[/coffee/i, "coffee"], [/tea/i, "tea"], [/chocolate/i, "chocolate"], [/wine/i, "wine"], [/subscription/i, "my subscription"]],
    defaults: ["my order", "my subscription"],
    link: { path: /\/(shop|products?|subscri)/i, title: "Shop" },
    scripts: [
      {
        story: (s) => `A subscriber asks to change their delivery and ${s.owns} support agent sorts it and suggests a new flavour.`,
        lines: (s) => [
          { from: "customer", text: `Hi! Can I skip next month's ${s.service === "my order" ? "delivery" : s.service}? Away travelling` },
          { from: "agent", text: "Of course. Next month is skipped, and your following delivery goes out as usual." },
          { from: "customer", text: "Thanks! Anything new I should try when I'm back?" },
          { from: "agent", text: "Lots of customers have been loving what's new this season. Here's the latest:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },
  {
    key: "retail", label: "Online store", icp: 3, channel: "imessage",
    match: /\b(retail|shop|store|ecommerce|e-commerce|consumer goods|home goods|furniture|toys|pet supplies)/i,
    role: "Support", summary: "Answers shoppers by text: orders, stock and returns.",
    jobs: ["Sends order tracking", "Answers product and stock questions", "Starts returns and exchanges", "Takes back-in-stock requests"],
    hands_off: ["Damaged orders", "Refund exceptions"],
    services: [],
    defaults: ["my order", "an exchange"],
    link: { path: /\/(track|orders?|returns?)/i, title: "Track your order" },
    scripts: [
      {
        story: (s) => `A shopper asks about their order and a restock, and ${s.owns} support agent answers both.`,
        lines: () => [
          { from: "customer", text: "Hi, when will my order arrive?" },
          { from: "agent", text: "Hi! It's out for delivery today. Here's the tracking:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Great. The other colour was sold out. Will it come back?" },
          { from: "agent", text: "It should. Want me to text you the moment it's back in stock?" },
          { from: "customer", text: "Yes please" },
          { from: "agent", text: "Done. You'll be the first to know." },
        ],
      },
    ],
  },

  // ---- 4 · Restaurants and hospitality ---------------------------------------------------------
  {
    key: "restaurant", label: "Restaurant", icp: 4, channel: "imessage",
    match: /\b(restaurant|bistro|trattoria|pizzeria|kitchen|eatery|dining|sushi|ramen|taqueria|steakhouse|brasserie)/i,
    role: "Reservations", summary: "Takes reservations and answers guests by text.",
    jobs: ["Books and changes tables", "Notes occasions and allergies", "Answers menu questions from your site", "Takes private-event inquiries"],
    hands_off: ["Large private events", "Complaints"],
    services: [[/brunch/i, "brunch"], [/patio/i, "the patio"], [/tasting menu|omakase/i, "the tasting menu"], [/private (dining|event)/i, "private dining"], [/happy hour/i, "happy hour"]],
    defaults: ["dinner", "a table"],
    link: { path: /\/(reserv|book|resy|opentable|tock)/i, title: "Your reservation" },
    scripts: [
      {
        story: (s) => `A guest asks for a table tonight and ${s.owns} reservations agent books it and notes the occasion.`,
        lines: (s) => [
          { from: "customer", text: `Hi! Any chance of a table for 4 tonight${s.place ? ` at ${s.place}` : ""}?` },
          { from: "agent", text: "Hi! I have 6:30 or 8:45 tonight for four. Which would you like?" },
          { from: "customer", text: "8:45 please. It's my friend's birthday" },
          { from: "agent", text: "Lovely. You're booked for 4 at 8:45, and I've let the team know it's a birthday. Your reservation:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "You're the best" },
        ],
      },
      {
        story: (s) => `A guest asks about ${s.service} and a dietary need, and ${s.owns} reservations agent books them in.`,
        lines: (s) => [
          { from: "customer", text: `Hi, are you doing ${s.service} this Sunday? One of us is gluten-free` },
          { from: "agent", text: "Hi! We are. I'll note the gluten-free guest so the team can walk you through the options. How many of you, and what time?" },
          { from: "customer", text: "3 of us around 11" },
          { from: "agent", text: "You're booked for 3 at 11:00 on Sunday, gluten-free noted. See you then!" },
        ],
      },
    ],
  },
  {
    key: "cafe", label: "Café and bakery", icp: 4, channel: "imessage",
    match: /\b(caf[eé]|coffee shop|bakery|patisserie|espresso|bagel|donut|doughnut)/i,
    role: "Orders", summary: "Takes pre-orders and catering requests and answers questions by text.",
    jobs: ["Takes pre-orders and pickup times", "Handles catering and large orders", "Answers menu and allergen questions", "Confirms pickups"],
    hands_off: ["Allergy guarantees", "Complaints"],
    services: [[/cake/i, "a cake"], [/catering/i, "catering"], [/croissant|pastr/i, "pastries"], [/sourdough|bread/i, "bread"], [/coffee/i, "coffee"]],
    defaults: ["a pre-order", "catering"],
    link: { path: /\/(order|menu|catering)/i, title: "Order ahead" },
    scripts: [
      {
        story: (s) => `A customer pre-orders ${s.service} for an office meeting and ${s.owns} orders agent sets the pickup time.`,
        lines: (s) => [
          { from: "customer", text: `Hi! Could I pre-order ${s.service} for a meeting Friday morning? About 12 people` },
          { from: "agent", text: `Absolutely. What time would you like to pick up${s.place ? ` at ${s.place}` : ""}?` },
          { from: "customer", text: "8:15 if possible" },
          { from: "agent", text: "Perfect, it'll be ready at 8:15 on Friday. You can see and adjust the order here:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },
  {
    key: "bar", label: "Bar and pub", icp: 4, channel: "imessage",
    match: /\b(bar|pub|tavern|brewpub|cocktail|lounge|taproom|wine bar)\b/i,
    role: "Reservations", summary: "Books tables and group events by text.",
    jobs: ["Books tables and group bookings", "Answers questions about events and specials", "Takes private-event inquiries"],
    hands_off: ["Large private events", "Complaints"],
    services: [[/trivia/i, "trivia night"], [/live music/i, "live music"], [/game|watch/i, "the game"], [/happy hour/i, "happy hour"]],
    defaults: ["a group booking", "a table"],
    link: { path: /\/(reserv|book|events)/i, title: "Your booking" },
    scripts: [
      {
        story: (s) => `A group texts for a table on a busy night and ${s.owns} reservations agent books it.`,
        lines: (s) => [
          { from: "customer", text: `Hey! Can we book a table for 8 on Friday for ${s.service}?` },
          { from: "agent", text: "Hey! I can do a table for 8 at 7:30 on Friday. Want it?" },
          { from: "customer", text: "Yes!" },
          { from: "agent", text: "Booked for 8 at 7:30 Friday under your name. See you then!" },
        ],
      },
    ],
  },
  {
    key: "hotel", label: "Hotel and hospitality", icp: 4, channel: "whatsapp",
    match: /\b(hotel|inn|resort|lodge|bed and breakfast|b&b|hostel|suites|hospitality)\b/i,
    role: "Concierge", summary: "Answers guests before and during their stay, by text.",
    jobs: ["Answers booking and room questions", "Handles early check-in and late check-out requests", "Recommends things to do", "Passes requests to the front desk"],
    hands_off: ["Billing disputes", "Complaints"],
    services: [[/spa/i, "the spa"], [/breakfast/i, "breakfast"], [/parking/i, "parking"], [/pool/i, "the pool"], [/shuttle/i, "the shuttle"]],
    defaults: ["early check-in", "a late check-out"],
    link: { path: /\/(book|rooms|stay)/i, title: "Your stay" },
    scripts: [
      {
        story: (s) => `A guest asks about early check-in and ${s.service}, and ${s.owns} concierge sorts both before arrival.`,
        lines: (s) => [
          { from: "customer", text: "Hi! We land early on Friday. Any chance of an early check-in?" },
          { from: "agent", text: "Hi! I've noted the request. If the room's ready early we'll text you, and you're welcome to leave bags with us either way." },
          { from: "customer", text: `Great. Is ${s.service} included?` },
          { from: "agent", text: "Here are all the details for your stay:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Perfect, see you Friday" },
        ],
      },
    ],
  },
  {
    key: "events", label: "Events and venues", icp: 4, channel: "imessage",
    match: /\b(events?|venues?|weddings?|banquets?|catering|party rentals?|planners?)\b/i,
    role: "Events", summary: "Answers event inquiries by text and books site visits.",
    jobs: ["Collects date, headcount and type of event", "Checks availability", "Books site visits and tastings", "Sends packages"],
    hands_off: ["Contracts", "Custom quotes"],
    services: [[/wedding/i, "a wedding"], [/corporate/i, "a corporate event"], [/birthday/i, "a birthday"], [/catering/i, "catering"]],
    defaults: ["an event", "a private party"],
    link: { path: /\/(events|packages|weddings|inquir|contact)/i, title: "Event packages" },
    scripts: [
      {
        story: (s) => `Someone planning ${s.service} asks about dates, and ${s.owns} events agent checks availability and books a visit.`,
        lines: (s) => [
          { from: "customer", text: `Hi! We're planning ${s.service} for about 80 people in June. Do you have Saturdays open?` },
          { from: "agent", text: "Hi! June 14 and June 28 are still open on Saturdays. Want to come see the space?" },
          { from: "customer", text: "Yes, could we visit next week?" },
          { from: "agent", text: "Of course. I have Tuesday at 5:30 or Thursday at 4. Here are the packages to look at before you come:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Thursday at 4 please" },
          { from: "agent", text: "Booked for Thursday at 4. See you then!" },
        ],
      },
    ],
  },

  // ---- 5 · Law and professional services --------------------------------------------------------
  {
    key: "law", label: "Law firm", icp: 5, channel: "imessage",
    match: /\b(law|legal|lawyer|attorney|solicitor|barrister|paralegal|notary)/i,
    role: "Intake", summary: "Answers new clients by text, gathers the basics and books a consultation.",
    jobs: ["Collects intake details", "Books consultations", "Answers questions about practice areas", "Sends document checklists"],
    hands_off: ["Legal advice", "Conflict checks", "Fee agreements"],
    services: [[/immigra|visa/i, "an immigration matter"], [/personal injury|accident|injur/i, "an accident claim"], [/family|divorce|custody/i, "a family matter"], [/estate|wills?|probate/i, "a will or estate matter"], [/real estate|closing|conveyanc/i, "a real estate closing"], [/employ/i, "an employment issue"], [/criminal|dui|dwi/i, "a criminal charge"], [/business|corporate/i, "a business matter"]],
    defaults: ["a legal matter", "a consultation"],
    link: { path: /\/(consult|contact|book|schedule)/i, title: "Your consultation" },
    scripts: [
      {
        story: (s) => `A potential client asks for help with ${s.service} after hours and ${s.owns} intake agent qualifies them and books a consultation.`,
        lines: (s) => [
          { from: "customer", text: `Hi, I need help with ${s.service}. Are you taking new clients?` },
          { from: "agent", text: `Hi, thanks for reaching out to ${s.short}. We are. Can you tell me a little about what's going on?` },
          { from: "customer", text: "I got a letter today and I'm not sure what my options are" },
          { from: "agent", text: `Understood. A first consultation is the best next step. I have Wednesday at 10 or Thursday at 2${s.at}. Which suits you?` },
          { from: "customer", text: "Wednesday at 10" },
          { from: "agent", text: "You're booked for Wednesday at 10. Please bring the letter. Here's your confirmation:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },
  {
    key: "accounting", label: "Accounting and tax", icp: 5, channel: "imessage",
    match: /\b(accounting|accountant|cpa|bookkeep|tax|payroll|audit)/i,
    role: "Intake", summary: "Answers new clients by text and books their first call.",
    jobs: ["Collects what the client needs", "Books discovery calls", "Sends document checklists", "Answers deadline questions"],
    hands_off: ["Tax advice", "Fees"],
    services: [[/personal tax|tax return/i, "my personal taxes"], [/corporate tax|business tax/i, "my business taxes"], [/bookkeep/i, "bookkeeping"], [/payroll/i, "payroll"], [/cross-border|us tax/i, "cross-border taxes"]],
    defaults: ["my taxes", "bookkeeping"],
    link: { path: /\/(book|contact|consult|schedule)/i, title: "Book a call" },
    scripts: [
      {
        story: (s) => `A small-business owner asks for help with ${s.service} and ${s.owns} intake agent books a first call and sends the checklist.`,
        lines: (s) => [
          { from: "customer", text: `Hi! I need help with ${s.service} this year. Are you taking new clients?` },
          { from: "agent", text: "Hi! We are. Is this for you personally, or for a business?" },
          { from: "customer", text: "For my small business, first year" },
          { from: "agent", text: "Got it. I can book a 20-minute intro call Tuesday at 1 or Thursday at 4:30. Which works?" },
          { from: "customer", text: "Tuesday" },
          { from: "agent", text: "Booked for Tuesday at 1. Here's the checklist of what to have handy for the call:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },
  {
    key: "finance", label: "Financial advice and insurance", icp: 5, channel: "imessage",
    match: /\b(financial|wealth|insurance|mortgage|advisor|adviser|planner|investment|broker)/i,
    role: "Intake", summary: "Answers new clients by text and books their first meeting.",
    jobs: ["Collects what the client needs", "Books first meetings", "Sends what to bring", "Routes existing clients to their advisor"],
    hands_off: ["Financial advice", "Policy changes"],
    services: [[/mortgage/i, "a mortgage"], [/car insurance|auto insurance/i, "car insurance"], [/home insurance/i, "home insurance"], [/life insurance/i, "life insurance"], [/retirement/i, "retirement planning"]],
    defaults: ["a first meeting", "a review"],
    link: { path: /\/(book|contact|consult|schedule|quote)/i, title: "Book a meeting" },
    scripts: [
      {
        story: (s) => `A new client asks about ${s.service} and ${s.owns} intake agent books a first meeting.`,
        lines: (s) => [
          { from: "customer", text: `Hi, I'm looking into ${s.service}. Can someone walk me through my options?` },
          { from: "agent", text: "Hi! Of course. A short first meeting is the best place to start. Would you prefer in person or a video call?" },
          { from: "customer", text: "Video call" },
          { from: "agent", text: "I have Monday at 12:30 or Wednesday at 6pm. Which suits you?" },
          { from: "customer", text: "Wednesday at 6" },
          { from: "agent", text: "Booked for Wednesday at 6. The video link and what to have handy are here:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },
  {
    key: "consulting", label: "Consulting and professional services", icp: 5, channel: "imessage",
    match: /\b(consult|advisory|architect|engineering firm|design services|recruit|staffing|coaching)/i,
    role: "Intake", summary: "Answers inbound inquiries by text and books intro calls.",
    jobs: ["Qualifies inbound inquiries", "Books intro calls", "Answers questions about services", "Sends case studies"],
    hands_off: ["Proposals and pricing", "Existing client escalations"],
    services: [],
    defaults: ["a project", "an intro call"],
    link: { path: /\/(contact|book|consult|work)/i, title: "Book an intro call" },
    scripts: [
      {
        story: (s) => `A prospective client asks whether ${s.short} can help and the intake agent books an intro call.`,
        lines: (s) => [
          { from: "customer", text: `Hi! We're looking for help with ${s.service}. Is this something you take on?` },
          { from: "agent", text: `Hi! Very likely. What's the project, and when are you hoping to start?` },
          { from: "customer", text: "Early next quarter. Happy to explain more on a call" },
          { from: "agent", text: "Perfect. I can book a 30-minute intro call Tuesday at 11 or Thursday at 3. Which works?" },
          { from: "customer", text: "Thursday" },
          { from: "agent", text: "Booked for Thursday at 3. Here's the invite and a bit more about how they work:" },
          { from: "agent", text: "", link: true },
        ],
      },
    ],
  },

  // ---- 6 · Real estate --------------------------------------------------------------------------
  {
    key: "leasing", label: "Property management and leasing", icp: 6, channel: "imessage",
    match: /\b(property management|leasing|apartments?|rentals?|tenants?|residential community|condos?)/i,
    role: "Leasing", summary: "Answers renters by text, books tours and takes maintenance requests.",
    jobs: ["Answers listing questions", "Books tours", "Pre-qualifies renters", "Takes maintenance requests"],
    hands_off: ["Lease negotiations", "Urgent maintenance (calls the on-call team)"],
    services: [[/studio/i, "a studio"], [/one-bed|1-bed|1 bed/i, "a one-bedroom"], [/two-bed|2-bed|2 bed/i, "a two-bedroom"], [/pet/i, "a pet-friendly unit"], [/parking/i, "parking"]],
    defaults: ["a one-bedroom", "a tour"],
    link: { path: /\/(availab|units|floor|apply|tour|listings)/i, title: "Available units" },
    scripts: [
      {
        story: (s) => `A renter asks about ${s.service} and ${s.owns} leasing agent shares what's available and books a tour.`,
        lines: (s) => [
          { from: "customer", text: `Hi! Do you have ${s.service} available for next month?` },
          { from: "agent", text: `Hi! A few are coming up${s.place ? ` at ${s.place}` : ""}. Here's everything available right now:` },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Could I see one this week?" },
          { from: "agent", text: "Of course. I can book a tour Wednesday at 5:30 or Saturday at 11. Which works?" },
          { from: "customer", text: "Saturday" },
          { from: "agent", text: "You're booked for Saturday at 11. Bring a photo ID and I'll have the unit open for you." },
        ],
      },
    ],
  },
  {
    key: "brokerage", label: "Real estate agents and brokerages", icp: 6, channel: "imessage",
    match: /\b(real estate|realtor|brokerage|realty|homes for sale|listing agent|buyers? agent)/i,
    role: "Concierge", summary: "Answers buyers and sellers by text and books showings and valuations.",
    jobs: ["Answers listing questions", "Books showings", "Books home valuations", "Routes hot leads to an agent"],
    hands_off: ["Offers and negotiations", "Contracts"],
    services: [[/condo/i, "a condo"], [/luxury/i, "a luxury home"], [/commercial/i, "a commercial space"], [/valuation|home value|evaluat/i, "a home valuation"]],
    defaults: ["a showing", "a home valuation"],
    link: { path: /\/(listings?|properties|homes|search)/i, title: "Listings" },
    scripts: [
      {
        story: (s) => `A buyer asks about a listing and ${s.owns} concierge books a showing and connects them with an agent.`,
        lines: () => [
          { from: "customer", text: "Hi! Is the 3-bed on your site still available?" },
          { from: "agent", text: "Hi! It is. Here are the details and photos:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Could we see it this weekend?" },
          { from: "agent", text: "Absolutely. Saturday at 1 or Sunday at 3:30?" },
          { from: "customer", text: "Sunday" },
          { from: "agent", text: "Booked for Sunday at 3:30. An agent will meet you there and text you that morning." },
        ],
      },
    ],
  },

  // ---- 7 · Startups ------------------------------------------------------------------------------
  {
    key: "b2bstartup", label: "B2B software startup", icp: 7, channel: "slack",
    match: /\b(b2b|saas|software|platform|productivity|analytics|fintech|financ|accounting|hr tech|workflow|automation|infrastructure)/i,
    role: "Support", summary: "Answers customers in Slack, onboards new teams and books demos.",
    jobs: ["Answers how-to questions", "Onboards new accounts", "Books demos for leads", "Flags churn risks"],
    hands_off: ["Bugs that need an engineer", "Contracts and billing"],
    services: [],
    defaults: ["onboarding", "a demo"],
    link: { path: /\/(docs|help|guide|demo)/i, title: "Getting started" },
    scripts: [
      {
        story: (s) => `A new customer asks ${s.owns} support agent in Slack how to roll it out to their team and gets a guide and a call.`,
        lines: (s) => [
          { from: "customer", text: `Hey! We just signed up for ${s.short}. How should we roll it out to the team?` },
          { from: "agent", text: "Welcome! Most teams start with one workflow and invite everyone once it's set up. Here's the getting-started guide:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Could someone walk us through it?" },
          { from: "agent", text: "Of course. I can book a 20-minute onboarding call Tuesday at 11 or Wednesday at 2." },
          { from: "customer", text: "Wednesday works" },
          { from: "agent", text: "Booked for Wednesday at 2. The invite's on its way." },
        ],
      },
    ],
  },

  {
    key: "consumerapp", label: "Consumer app", icp: 7, channel: "imessage",
    match: /\b(consumer|mobile app|ios app|android|social network|community app|dating|travel app|edtech|creator)/i,
    role: "Support", summary: "Answers users by text and gets them set up.",
    jobs: ["Answers how-to questions", "Walks new users through setup", "Collects feedback and bugs", "Helps with account issues"],
    hands_off: ["Billing disputes", "Bugs that need an engineer"],
    services: [],
    defaults: ["getting started", "my account"],
    link: { path: /\/(help|support|faq|docs|guide)/i, title: "Help center" },
    scripts: [
      {
        story: (s) => `A new user asks how to get started and ${s.owns} support agent walks them through setup and sends the guide.`,
        lines: (s) => [
          { from: "customer", text: `Hey, just signed up for ${s.short}. What's the fastest way to get started?` },
          { from: "agent", text: "Welcome! It takes about two minutes: finish your profile, then turn on notifications so you don't miss anything." },
          { from: "customer", text: "Done. What should I try first?" },
          { from: "agent", text: "Start with the feature most people love on day one. Here's a quick guide:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Nice, thanks!" },
        ],
      },
    ],
  },
  // ---- 8–10 · Partners -----------------------------------------------------------------------------
  {
    key: "agency", label: "Agency", icp: 8, channel: "imessage",
    match: /\b(agency|marketing|advertising|creative|branding|seo|web design|digital|media|pr firm|studio)/i,
    role: "Front Desk", summary: "Qualifies new client inquiries by text and books intro calls.",
    jobs: ["Qualifies inbound leads", "Books intro calls", "Answers questions about services", "Sends case studies"],
    hands_off: ["Proposals and pricing", "Existing client escalations"],
    services: [[/seo/i, "SEO"], [/paid|ads|ppc/i, "paid ads"], [/brand/i, "a rebrand"], [/web(site)? design|web dev/i, "a new website"], [/social/i, "social media"], [/content/i, "content"]],
    defaults: ["a project", "marketing help"],
    link: { path: /\/(contact|work|case|book|start)/i, title: "Our work" },
    scripts: [
      {
        story: (s) => `A business owner asks about ${s.service} and ${s.owns} front desk qualifies them and books an intro call.`,
        lines: (s) => [
          { from: "customer", text: `Hi! We're looking for help with ${s.service}. Do you work with smaller businesses?` },
          { from: "agent", text: "Hi! We do. What does the business do, and what would a great result look like in six months?" },
          { from: "customer", text: "Local clinic, want more new patients from Google" },
          { from: "agent", text: "That's right in our wheelhouse. Here's some work for businesses like yours:" },
          { from: "agent", text: "", link: true },
          { from: "agent", text: "I can book a 30-minute intro call Tuesday at 10 or Thursday at 2. Which works?" },
          { from: "customer", text: "Thursday" },
        ],
      },
    ],
  },
  {
    key: "verticalsaas", label: "Vertical software", icp: 9, channel: "slack",
    match: /\b(software|saas|platform|booking software|practice management|pos|scheduling|crm)\b/i,
    role: "Support", summary: "Answers customers' how-to questions and onboards new accounts.",
    jobs: ["Answers how-to questions", "Onboards new accounts", "Books training sessions", "Flags churn risks"],
    hands_off: ["Bugs", "Billing changes"],
    services: [],
    defaults: ["a second location", "a new staff account"],
    link: { path: /\/(help|docs|support|guide)/i, title: "Help center" },
    scripts: [
      {
        story: (s) => `A customer asks ${s.owns} support agent in Slack how to add ${s.service} and gets the steps and a guide.`,
        lines: (s) => [
          { from: "customer", text: `Hey! Quick one: how do I add ${s.service} in ${s.short}?` },
          { from: "agent", text: "Hi! Settings, then Locations, then Add. Your existing setup copies over, so it takes about a minute." },
          { from: "customer", text: "Will my team see both?" },
          { from: "agent", text: "Yes, anyone with access to the first one sees the second too. Step-by-step guide here:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Perfect, thanks" },
        ],
      },
    ],
  },
  {
    key: "devtools", label: "API and agent companies", icp: 10, channel: "slack",
    match: /\b(api|sdk|developer|infrastructure|agents?|llm|ai|model|devtools|open source)\b/i,
    role: "Support", summary: "Answers developers in Slack and gets them to production.",
    jobs: ["Answers API and docs questions", "Helps with first integration", "Routes enterprise leads", "Flags incidents to the team"],
    hands_off: ["Outages", "Custom contracts"],
    services: [],
    defaults: ["going live", "rate limits"],
    link: { path: /\/(docs|documentation|guides?|reference|quickstart)/i, title: "Docs" },
    scripts: [
      {
        story: (s) => `A developer asks ${s.owns} support agent in Slack about going to production and gets the checklist and a handoff.`,
        lines: (s) => [
          { from: "customer", text: `Hey, we're about to go live with ${s.short}. Anything we should check first?` },
          { from: "agent", text: "Congrats! Make sure you're on production keys and that retries are on for timeouts. That covers most issues." },
          { from: "customer", text: "Is there a checklist?" },
          { from: "agent", text: "Yes, here's the go-live guide:" },
          { from: "agent", text: "", link: true },
          { from: "customer", text: "Could someone look at our setup before launch?" },
          { from: "agent", text: "Of course. I've flagged it to the team and someone will reach out today." },
        ],
      },
    ],
  },
];

const BY_ICP: Record<number, string> = { 1: "clinic", 2: "trades", 3: "retail", 4: "restaurant", 5: "consulting", 6: "brokerage", 7: "b2bstartup", 8: "agency", 9: "verticalsaas", 10: "devtools" };

type Business = { id: string; name: string; icp: number | null; category: string | null; city: string | null; url: string | null };

/** Which sub-industry a business is: its ICP's archetypes first (by category, then site), then any, then its ICP's default. */
export function archetypeFor(business: Business, profile?: Pick<SiteProfile, "vertical" | "summary" | "textSample"> | null): Archetype {
  const pool = business.icp ? ARCHETYPES.filter((item) => item.icp === business.icp) : ARCHETYPES;
  const tries = [business.name, business.category, profile?.vertical, [profile?.summary, profile?.textSample?.slice(0, 4000)].filter(Boolean).join(" ")];
  for (const text of tries) {
    if (!text) continue;
    const hit = pool.find((item) => item.match.test(text));
    if (hit) return hit;
  }
  return ARCHETYPES.find((item) => item.key === BY_ICP[business.icp ?? 1])!;
}

const STREET = /\b\d{1,5}\s+((?:[A-Z][\w'.-]*\s+){0,3}(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Way|Lane|Ln|Pl|Place|Pkwy|Parkway|Hwy|Highway|Sq|Square|Cres|Crescent|Ct|Court|Ter|Terrace|Cir|Circle))\b/;

/** "591 Yonge St, Suite 201" → "Yonge St". Distinct streets only. */
function places(profile: Pick<SiteProfile, "facts"> | null): string[] {
  const out: string[] = [];
  for (const raw of profile?.facts?.locations ?? []) {
    const street = raw.match(STREET)?.[1]?.replace(/\s+/g, " ").trim();
    if (street && !out.some((item) => item.toLowerCase() === street.toLowerCase())) out.push(street);
  }
  return out;
}

/** The blanks, from their own site only. */
export function slotsFor(archetype: Archetype, business: Business, profile: Pick<SiteProfile, "facts" | "textSample" | "summary" | "offerings"> | null): Slots {
  const short = shortName(business.name, 34);
  const text = [profile?.summary, profile?.textSample, ...(profile?.offerings ?? [])].filter(Boolean).join(" ");
  const found = archetype.services.filter(([re]) => re.test(text)).map(([, label]) => label);
  const [place, place2] = places(profile);
  return {
    short,
    owns: short.endsWith("s") ? `${short}'` : `${short}'s`,
    service: found[0] ?? archetype.defaults[0],
    service2: found[1] ?? archetype.defaults[1],
    at: place ? ` at our ${place} location` : "",
    place: place ?? null,
    place2: place2 ?? null,
    city: business.city,
  };
}

/** Their own page to send in the chat (booking, menu, docs…), else their homepage. */
export function linkFor(archetype: Archetype, profile: Pick<SiteProfile, "pages" | "url"> | null, fallback: string): { url: string; title: string } {
  const page = profile?.pages?.find((url) => archetype.link.path.test(new URL(url).pathname));
  return { url: page ?? profile?.url ?? fallback, title: page ? archetype.link.title : "Visit us" };
}

/** The agent for this business: named by its job, doing what its industry needs, knowing what its site says. */
export function briefFor(business: Business, profile?: Pick<SiteProfile, "facts" | "textSample" | "summary" | "offerings" | "vertical"> | null): AgentBrief {
  const archetype = archetypeFor(business, profile);
  const slots = slotsFor(archetype, business, profile ?? null);
  const text = [profile?.summary, profile?.textSample, ...(profile?.offerings ?? [])].filter(Boolean).join(" ");
  const services = archetype.services.filter(([re]) => re.test(text)).map(([, label]) => label.replace(/^(an?|the|my)\s/, ""));
  const where = places(profile ?? null);
  const knows = [
    services.length ? `Your services: ${services.slice(0, 5).join(", ")}` : "Your services, from your site",
    where.length ? `Your locations: ${where.slice(0, 4).join(", ")}` : null,
    "Your booking link and policies",
  ].filter((item): item is string => !!item);
  return {
    name: `${slots.short} ${archetype.role}`,
    role: archetype.role,
    summary: archetype.summary,
    jobs: archetype.jobs,
    knows,
    hands_off: archetype.hands_off,
    channels: archetype.channel === "slack" ? ["Slack", "iMessage", "Email"] : archetype.channel === "whatsapp" ? ["WhatsApp", "iMessage", "SMS"] : ["iMessage", "SMS", "Instagram DMs"],
  };
}

/** One conversation for this business. `variant` picks between a type's scripts so repeat demos differ. */
export function playbookDemo(business: Business, profile: SiteProfile | null, variant = 0): { channel: DemoChannel; story: string; lines: { from: "customer" | "business"; text: string; link?: { url: string; title: string } | null }[]; archetype: string } {
  const archetype = archetypeFor(business, profile);
  const slots = slotsFor(archetype, business, profile);
  const script = archetype.scripts[Math.abs(variant) % archetype.scripts.length];
  const link = linkFor(archetype, profile, business.url ?? `https://${business.name}`);
  const lines: { from: "customer" | "business"; text: string; link?: { url: string; title: string } | null }[] = [];
  for (const line of script.lines(slots)) {
    if (line.link) {
      // A link card follows the agent's line that introduces it.
      const last = lines[lines.length - 1];
      if (last && last.from === "business" && !last.link) last.link = link;
      else lines.push({ from: "business", text: "Here you go:", link });
      continue;
    }
    lines.push({ from: line.from === "agent" ? "business" : "customer", text: line.text });
  }
  return { channel: archetype.channel, story: script.story(slots), lines, archetype: archetype.label };
}

/** For a quick look at what the playbook covers. */
export const PLAYBOOK = ARCHETYPES.map((item) => ({ key: item.key, label: item.label, icp: item.icp, channel: item.channel, role: item.role }));
