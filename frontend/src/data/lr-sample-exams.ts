import type { LrExam, LrGroup } from "../lib/attempts/lr-exam";

// Đề minh họa theo canvas, chỉ dùng khi mở màn làm bài không kèm examId.
const group = (
  part: Partial<LrGroup> & Pick<LrGroup, "type" | "questions">,
): LrGroup => ({
  title: null,
  instruction: "",
  from: part.questions[0]?.from ?? null,
  to: part.questions[part.questions.length - 1]?.to ?? null,
  imageUrl: null,
  options: [],
  pick: null,
  wordLimit: null,
  body: "",
  rows: [],
  headerCells: [],
  prompt: "",
  ...part,
});
const mcq = (from: number, text: string, options: string[]) => ({
  from,
  to: from,
  text,
  options: options.map((t, i) => ({ label: "ABC"[i], text: t })),
});
const blank = (from: number) => ({ from, to: from, text: "", options: [] });

export const readingSample: LrExam = {
  examSkillId: "",
  skill: "READING",
  form: "ACADEMIC",
  title: "Test 1",
  setName: "Đề mẫu",
  durationMinutes: 60,
  sections: [
    {
      orderNo: 1,
      title: "Urban green spaces",
      images: [],
      audioUrl: null,
      paragraphs: [
        {
          label: "A",
          text: "Urban green spaces provide more than attractive scenery. Studies suggest that spending time in parks can reduce stress and encourage physical activity.",
        },
        {
          label: "B",
          text: "In one city, a former car park was transformed into a community garden in 2019. Local residents now grow vegetables there and take part in weekend workshops. The project is managed by volunteers rather than a private company.",
        },
        {
          label: "C",
          text: "Although maintaining these spaces requires funding, supporters argue that the benefits to public health make the investment worthwhile.",
        },
      ],
      groups: [
        group({
          type: "MCQ_SINGLE",
          instruction: "Choose the correct letter, A, B or C.",
          questions: [
            mcq(1, "What is one benefit of spending time in parks?", [
              "Reduced stress",
              "Higher traffic levels",
              "Longer working hours",
            ]),
            mcq(2, "When was the car park transformed?", [
              "2009",
              "2019",
              "2023",
            ]),
            mcq(3, "Who manages the garden?", [
              "A private company",
              "The police",
              "Volunteers",
            ]),
            mcq(4, "Why do supporters say the investment is worthwhile?", [
              "Benefits to public health",
              "Lower taxes",
              "Faster roads",
            ]),
          ],
        }),
      ],
    },
  ],
};

export const listeningSample: LrExam = {
  examSkillId: "",
  skill: "LISTENING",
  form: null,
  title: "Test 1",
  setName: "Đề mẫu",
  durationMinutes: 30,
  sections: [
    {
      orderNo: 1,
      title: "Booking a guided tour",
      paragraphs: [],
      images: [],
      audioUrl: null,
      groups: [
        group({
          type: "NOTE_COMP",
          instruction:
            "Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.",
          body: "**Tour name:** Old Town Walk\n**Day:** ___\n**Meeting point:** ___ entrance\n**Cost per person:** £ ___",
          questions: [blank(1), blank(2), blank(3)],
        }),
        group({
          type: "MCQ_SINGLE",
          instruction: "Choose the correct letter, A, B or C.",
          questions: [
            mcq(4, "What should visitors bring?", [
              "Comfortable shoes",
              "A camera",
              "Cash only",
            ]),
            mcq(5, "The guide recommends booking", [
              "online",
              "by phone",
              "at the station",
            ]),
            mcq(6, "Which building will the group visit first?", [
              "The old library",
              "City museum",
              "Town hall",
            ]),
          ],
        }),
      ],
    },
  ],
};
