// Plain-language education drafts. They stay DRAFT until a qualified reviewer checks them.
// No references are invented: editors add reputable sources before publishing.
export const CATEGORIES = [
  { name: "Understanding conditions", slug: "understanding-conditions", description: "Plain-language overviews of reproductive health topics." },
  { name: "Cycle and symptoms", slug: "cycle-and-symptoms", description: "Understanding and recording your cycle and how you feel." },
  { name: "Getting support", slug: "getting-support", description: "Talking to people you trust and preparing for appointments." },
];

const DISCLAIMER =
  "\n\n> This article is general education only. It is not medical advice and cannot diagnose any condition. If you are worried about your health, please speak with a qualified health professional.";

export const ARTICLES = [
  {
    title: "Understanding endometriosis",
    category: "understanding-conditions",
    summary: "A short, plain-language overview of what endometriosis is and why a professional assessment matters.",
    body: `## What it is

Endometriosis is a long-term condition in which tissue similar to the lining of the womb is found in other places in the body, most often in the pelvis.

## Symptoms vary

Some people have no symptoms at all. Others notice things such as painful periods, pelvic pain, pain during or after sex, pain when passing urine or opening the bowels, heavy bleeding, tiredness, or difficulty becoming pregnant.

## Why symptoms are not enough

These experiences can have many different causes. Having one or more of them does **not** mean you have endometriosis. Only a qualified health professional can assess your symptoms and decide what checks or care are right for you.

## What you can do

- Notice how you feel and write it down.
- Share your concerns with a trusted adult or a health professional.
- Ask questions until you understand the plan.${DISCLAIMER}`,
  },
  {
    title: "Period pain: when to seek help",
    category: "cycle-and-symptoms",
    summary: "Mild cramps are common, but pain that is severe, persistent, worsening or disruptive deserves professional attention.",
    body: `## Pain is common, but it should not control your life

Many people feel some cramping around their period. You do not have to simply put up with pain that stops you going to school or work, joining daily activities, or sleeping.

## Consider speaking with a health professional if

- pain is severe, keeps coming back, or is getting worse over time
- over-the-counter approaches recommended on the product label do not help
- pain happens outside your period, during sex, or when passing urine or opening the bowels
- bleeding is very heavy or you feel dizzy or very tired

## Needing care quickly

Seek urgent help from local emergency services or a nearby health facility for very severe or rapidly worsening pain, fainting, or fever together with pelvic pain.${DISCLAIMER}`,
  },
  {
    title: "Tracking your menstrual cycle",
    category: "cycle-and-symptoms",
    summary: "How to record dates and symptoms in a simple way, and why tracking is not a diagnosis.",
    body: `## Why track?

A simple record helps you notice your own patterns and gives you clear information to share if you decide to talk to a health professional.

## What to write down

1. The first day of each period and how many days it lasts.
2. How heavy the flow feels (light, medium, heavy).
3. Symptoms such as cramps, back pain, tiredness or headaches.
4. Optional: a pain score from 0 to 10, and a short note.

## Keep it private

Do not write names, phone numbers or other identifying details in notes.

## Remember

Tracking helps you understand your body. It cannot tell you whether you have a medical condition.${DISCLAIMER}`,
  },
  {
    title: "Talking to a trusted adult or health professional",
    category: "getting-support",
    summary: "Supportive ways to start a conversation about periods, pain or other concerns.",
    body: `## Starting the conversation

It can feel awkward to talk about periods or pain. Choose a calm moment and a person you trust, such as a parent, guardian, older relative, teacher, school nurse or health worker.

## Helpful ways to begin

- "I've been having something that worries me and I'd like your help."
- "Can I show you what I've been noticing?"

## Be specific

Say how often it happens, how strong it feels, how long it lasts and how it affects your day. A written record can help.

## If the first person does not listen

You are allowed to ask someone else. Your concerns are worth taking seriously.${DISCLAIMER}`,
  },
  {
    title: "Questions to ask at a health appointment",
    category: "getting-support",
    summary: "A neutral checklist to help you get the most from a visit. It is not a diagnostic pathway.",
    body: `## Before you go

Write down your main concerns, when they started, and anything that makes them better or worse. Bring your cycle record if you have one.

## Questions you might ask

- What could be causing these symptoms?
- Are there any checks or tests you recommend, and why?
- What are my options, including their benefits and risks?
- What should I do if things change or get worse?
- When should I come back?

## After the visit

Write down what you were told. If you did not understand something, you can ask again.${DISCLAIMER}`,
  },
  {
    title: "Reproductive health myths and facts",
    category: "understanding-conditions",
    summary: "Gently correcting a few common misunderstandings. Editors must add reviewed references before publishing.",
    body: `## Myth: Severe period pain is just normal

**Fact:** Some cramping is common, but pain that is severe, persistent or disruptive deserves attention from a health professional.

## Myth: A tracking app can tell me what condition I have

**Fact:** Tracking helps you notice patterns. Only a qualified professional can assess symptoms.

## Myth: If I have a symptom, I must have a serious condition

**Fact:** Most symptoms have several possible causes. Try not to jump to conclusions, and ask for help.

## Where to learn more

Use trusted sources such as your local health facility or a qualified professional.${DISCLAIMER}`,
  },
];

// Cross-validation means from ai-service/training on Dataset B (2026-12-09, seed 42). Research metrics only.
export const MODEL_RUNS = [
  { modelName: "Logistic Regression", metrics: { accuracy: 0.6097, precision: 0.5178, recall: 0.6298, f1: 0.5683, rocAuc: 0.6549 } },
  { modelName: "Decision Tree", metrics: { accuracy: 0.5927, precision: 0.5007, recall: 0.6356, f1: 0.5598, rocAuc: 0.6392 } },
  { modelName: "Random Forest", metrics: { accuracy: 0.6058, precision: 0.5133, recall: 0.6445, f1: 0.5714, rocAuc: 0.6552 } },
];
