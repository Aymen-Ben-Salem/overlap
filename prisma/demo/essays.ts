/**
 * The demo assignment's texts: twelve student essays on phones in the
 * classroom and one reference. Some copy each other on purpose, so the first
 * analysis run has something to find:
 *
 *   Lucas Martin    verbatim copy of Amira Haddad
 *   Sofia Rossi     lightly reworded copy of Amira Haddad
 *   Yanis Belkacem  Noah Fischer's sentences, shuffled
 *   Emma Wilson     one paragraph copied from the reference
 *   Hugo Lefèvre    copy of Chloé Dubois (French), accents dropped, a few words changed
 *
 * Omar, Inès, Daniel and Mei wrote clean essays on the same topic: they share
 * vocabulary with everyone but no passages, so they should come out Clear.
 */

import { PHONES_ESSAY, PHONES_ESSAY_INDEPENDENT } from "../../lib/analysis/fixtures";

export const REFERENCE = {
  title: "Attention in the connected classroom",
  text: `Attention is the scarcest resource in any classroom. Psychologists describe it as a spotlight rather than a floodlight: it can be pointed at one demanding task at a time, and every switch between tasks carries a cost. When a learner turns from an equation to a message and back again, the mind needs time to rebuild the context it abandoned, and part of the original thought is often lost on the way.

Smartphones are engineered to win the competition for that spotlight. Badges, vibrations and endless feeds reward the brain with small, unpredictable surprises, the same pattern of reward that makes slot machines so hard to leave. A device lying face down on a desk can still pull at a student's thoughts, because part of the mind keeps waiting for the next signal.

Experiments in several countries suggest that the mere presence of a phone lowers performance on tasks that require working memory. In one study, students who left their phones in another room solved more problems than classmates whose phones were silent but within reach. The effect was strongest for those who described themselves as heavily dependent on their devices.

None of this means that technology has no place in education. It means that the conditions of use matter more than the device itself. Clear routines, defined moments for research and spaces free of notifications allow students to benefit from digital tools without surrendering their attention to them.`,
};

/** A light rewording: punctuation, capitals, filler words and a handful of synonyms. */
const REWORDED = `Few objects have changed school life as fast as the smartphone! Ten years ago, a teacher could still ask the class to put their devices away and expect that request to be followed without much protest. Today, the phone has become an extension of the student – holding their friendships, their calendar, their music, and often their homework.

Supporters of phones in classrooms argue that the device is simply a powerful research tool. A pupil who can check a historical date, translate an unfamiliar expression, or watch a short demonstration of a chemical reaction learns faster than one who must wait for the library. In this view, banning phones means banning curiosity itself.

Critics reply that the very device which opens the world also fragments attention. Notifications arrive every few minutes, and every interruption costs several minutes of renewed concentration. Several studies have reported that pupils do better on written examinations when their phones are kept outside the classroom rather than silenced in their pockets.

The most reasonable policy probably lies between these two positions. Schools could keep phones out of sight during lessons, while teaching pupils explicitly how to use them for research in dedicated sessions. Such a rule treats young people as future adults who must learn self-control, instead of pretending the temptation will disappear on its own.`;

/** Every sentence of a text in a fixed scrambled order, regrouped three to a paragraph. */
function shuffleSentences(text: string): string {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const order = sentences.map((_, i) => i).sort((a, b) => ((a * 7) % sentences.length) - ((b * 7) % sentences.length) || a - b);
  const paragraphs: string[] = [];
  for (let i = 0; i < order.length; i += 3) {
    paragraphs.push(order.slice(i, i + 3).map((index) => sentences[index]).join(" "));
  }
  return paragraphs.join("\n\n");
}

const [, REFERENCE_SECOND_PARAGRAPH] = REFERENCE.text.split("\n\n");

const EMMA = `Every September the same debate returns to our staff room and to our family dinner tables: should phones be allowed in lessons? Having spent most of my secondary school years with a phone in my bag, I think the answer depends less on rules than on understanding why the device is so distracting.

${REFERENCE_SECOND_PARAGRAPH}

That explains why willpower alone rarely works. My friends and I would promise ourselves not to check our screens during a revision session, and within ten minutes someone would glance at a notification and the whole table would follow. The problem was never a lack of discipline but a contest we were not built to win.

Schools should therefore focus on removing temptation rather than punishing it. Boxes at the classroom door, lessons that build research skills on purpose, and honest conversations about how apps are designed would do more than any blanket ban written in the student handbook.`;

const CHLOE = `Le téléphone portable est devenu le compagnon permanent des élèves. Dans la cour comme dans le bus, il sert à discuter avec les amis, à écouter de la musique et à vérifier les devoirs du lendemain. Il n'est donc pas surprenant qu'il pose autant de questions aux enseignants.

D'un côté, l'appareil offre un accès immédiat au savoir. Un élève peut chercher une définition, traduire une phrase ou regarder une courte vidéo qui explique une expérience de physique. Interdire le téléphone revient parfois à se priver d'un outil précieux.

De l'autre côté, les notifications interrompent sans cesse la concentration. Chaque message reçu détourne l'attention pendant plusieurs minutes, et beaucoup d'élèves avouent consulter leur écran même pendant les contrôles. Plusieurs établissements qui ont interdit les portables constatent des classes plus calmes et des résultats en hausse.

La meilleure solution consiste sans doute à fixer des règles claires. Les téléphones pourraient rester rangés pendant les cours et ne sortir que pour des activités de recherche annoncées par le professeur. Ainsi, les élèves apprendraient à maîtriser l'outil au lieu de se laisser dominer par lui.`;

/** Chloé's essay typed on a keyboard without accents, with a few words swapped. */
const HUGO = CHLOE.replace("Le téléphone portable", "Le portable")
  .replace("Dans la cour comme dans le bus", "Dans la cour comme dans le train")
  .replace("une courte vidéo", "une petite vidéo")
  .replace("La meilleure solution", "La solution la plus simple")
  .normalize("NFD")
  .replace(/\p{M}/gu, "");

const OMAR = `Debates about phones in school usually assume that every pupil owns one. In my class that is not true. Three of my classmates share a family device with their siblings, and one has no phone at all. When a teacher builds an activity around apps, those students either watch over a neighbour's shoulder or quietly give up.

A policy that depends on personal devices turns a family's income into a classroom advantage. The pupil with the newest model gets the fastest searches and the clearest camera, while the pupil with a cracked screen struggles to load a page. Teachers rarely see this, because nobody wants to admit in front of friends that their equipment is worse.

If schools want screens in lessons, they should provide them. A trolley of shared tablets, charged and managed by the school, would give everyone the same tool and keep private messages out of the room. Personal phones could then stay in bags, and the question of fairness would disappear along with the distraction.`;

const INES = `As class representative I hear complaints from both sides. Teachers tell me they are tired of repeating instructions to pupils who were reading messages, and pupils tell me they feel anxious when they cannot see whether someone has written to them. Both complaints deserve to be taken seriously.

What strikes me most is how tired everyone looks in the morning. Many of my classmates admit they scroll until past midnight and arrive at school having slept five or six hours. No classroom rule can fix a habit that begins at home, yet the school day pays the price for it.

I would like our school to treat phones as a health topic rather than only a discipline topic. Short workshops on sleep, on notifications and on how social networks keep us online could help pupils choose their own limits. Rules imposed from above are followed while someone is watching; habits we understand are followed when nobody is.`;

const DANIEL = `Every new technology has entered the classroom accompanied by alarm. When pocket calculators appeared, some teachers predicted that nobody would be able to do mental arithmetic within a generation. When laptops arrived, critics warned that handwriting would vanish and that note taking would become mindless copying.

Some of those fears proved exaggerated and some proved partly right. Pupils still learn arithmetic, but most of them reach for a calculator sooner than their grandparents did. Laptops made notes longer but not always better, since typing every word a lecturer says is not the same as thinking about it.

The smartphone deserves the same calm examination. Instead of asking whether it is good or bad, we should ask which tasks it improves and which tasks it damages. Looking up a fact is improved; following a long argument is damaged. A sensible school would design its rules around that difference, allowing the device for the first kind of task and removing it for the second.`;

const MEI = `Our school tried a simple experiment last spring. At the start of each lesson, pupils placed their phones in a numbered pocket hanging by the door, and collected them when the bell rang. Nobody was punished and nobody was searched; the pocket was simply where phones lived during class.

The first week was uncomfortable. Several pupils kept glancing at the door, and a few asked to leave early to check on something urgent. By the third week the glances had stopped. Teachers reported fewer interruptions, and in a survey most pupils said they found it easier to concentrate, even those who had protested at the start.

What made the experiment work was its predictability. Everyone knew exactly when the phone would come back, so there was no fear of missing something for hours. I think any school could copy the idea at almost no cost, and it avoids the arguments that follow a complete ban.`;

export type DemoSubmission = { label: string; filename: string | null; text: string };

export const SUBMISSIONS: DemoSubmission[] = [
  { label: "Amira Haddad", filename: "amira_haddad.docx", text: PHONES_ESSAY },
  { label: "Lucas Martin", filename: "lucas_martin.pdf", text: PHONES_ESSAY },
  { label: "Sofia Rossi", filename: "sofia-rossi.docx", text: REWORDED },
  { label: "Noah Fischer", filename: "noah_fischer.pdf", text: PHONES_ESSAY_INDEPENDENT },
  { label: "Yanis Belkacem", filename: "yanis.belkacem.txt", text: shuffleSentences(PHONES_ESSAY_INDEPENDENT) },
  { label: "Emma Wilson", filename: "emma_wilson.docx", text: EMMA },
  { label: "Chloé Dubois", filename: "chloe_dubois.pdf", text: CHLOE },
  { label: "Hugo Lefèvre", filename: null, text: HUGO },
  { label: "Omar Benali", filename: "omar_benali.docx", text: OMAR },
  { label: "Inès Moreau", filename: "ines_moreau.pdf", text: INES },
  { label: "Daniel Okafor", filename: "daniel_okafor.txt", text: DANIEL },
  { label: "Mei Lin", filename: "mei_lin.docx", text: MEI },
];
