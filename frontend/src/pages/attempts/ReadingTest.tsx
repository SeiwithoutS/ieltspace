import LrExamScreen from "../../components/attempts/lr/LrExamScreen";
import type { ScreenProps } from "../../components/attempts/types";
import { readingSample } from "../../data/lr-sample-exams";

export default function ReadingTest(props: ScreenProps) {
  return <LrExamScreen {...props} skill="READING" sample={readingSample} />;
}
