import { useState } from "react";
import { DesktopRequiredDialog } from "../../components/exams/TestScreenGuard";
import LearnerHeader from "../../components/navigation/LearnerHeader";
import FeaturedSamples from "../../components/samples/FeaturedSamples";
import { useDailyMotivation } from "../../lib/learner/daily-motivation";
import { useAccount } from "../../lib/auth/account";
import OnboardingGoals from "../../components/profile/OnboardingGoals";
import StudyProgress from "../../components/learner/StudyProgress";
import StudyResults from "../../components/learner/StudyResults";
import { styleOf, cssText, getAccentColors } from "../../lib/shared/styles";

import { LatestExamSets, LatestPractice, LatestVocabulary } from "./LandingCatalog";
import LandingStudyActions from "./LandingStudyActions";

export default function StudentLanding({ accent }: { accent?: string }) {
  const account = useAccount();
  const motivation = useDailyMotivation();
  const v = getAccentColors(accent);
  const [guardOpen, setGuardOpen] = useState(false);
  const showGuard = () => setGuardOpen(true);
  return (
    <>
      <OnboardingGoals userId={account.id} />
      {"\n"}
      {"\n"}
      <style>
        {cssText(
          "\nbody{margin:0;background:#FCFBF7}\na{color:#2963CC}\n.bu-dd-menu{display:none}.bu-dd:hover .bu-dd-menu,.bu-dd:focus-within .bu-dd-menu{display:block}.bu-dd:hover > a{background:#F3F0EA}\n",
        )}
      </style>
      {"\n"}
      {"\n"}
      <div
        style={styleOf(
          "font-family: 'Inter', 'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif; color: #352637; background: #FCFBF7; font-size: 15px; line-height: 1.6; min-height: 3700px",
        )}
      >
        {"\n"}
        {"\n"}
        <LearnerHeader active="home" />
        {"\n\n"}
        {"\n"}
        <div
          style={styleOf(
            "background: linear-gradient(135deg, #E3ECFD 0%, #E6F3EC 100%); border-bottom: 1.5px solid #D6D4D0",
          )}
        >
          <div
            style={styleOf(
              "max-width: 1200px; margin: 0 auto; padding: 44px 24px 48px; display: flex; flex-direction: column; gap: 24px",
            )}
          >
            {"\n"}
            <div>
              <div
                style={styleOf(
                  "display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #706473",
                )}
              >
                <span
                  style={styleOf(
                    "width: 8px; height: 8px; border-radius: 50%; background: " +
                      v.accent,
                  )}
                ></span>
                <span>{"Chào mừng quay lại"}</span>
              </div>
              <h1
                className="m-0 mt-3 text-[34px] md:text-[44px] leading-tight font-bold tracking-tight text-[var(--attempt-text-352637,#352637)]"
                style={{ fontFamily: "'IBM Plex Serif', Georgia, serif" }}
              >
                {"Học một chút, tiến xa hơn."}
              </h1>
              <p style={styleOf("margin: 6px 0 0; color: #4B3D4D")}>
                {account.name}, hôm nay bạn muốn chinh phục kỹ năng nào?
              </p>
            </div>
            {"\n"}
            <div className="flex flex-col md:flex-row gap-5 items-stretch">
              <div className="flex-1 md:flex-[1.7] min-w-0 p-6 sm:p-9 md:p-10 rounded-[26px] border-solid border-[1.5px] border-[#352637] bg-[#352637] text-white flex flex-col gap-3.5">
                {"\n"}
                <div
                  style={styleOf(
                    "display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #CABFAE",
                  )}
                >
                  <span style={styleOf("color: #FBEDBF")}>
                    <svg
                      width={"16"}
                      height={"16"}
                      viewBox={"0 0 24 24"}
                      fill={"none"}
                      stroke={"currentColor"}
                      strokeWidth={"2"}
                      strokeLinecap={"round"}
                      strokeLinejoin={"round"}
                    >
                      <path
                        d={
                          "M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9z"
                        }
                      ></path>
                    </svg>
                  </span>
                  {"Động lực mỗi ngày"}
                </div>
                {"\n"}
                <div
                  style={styleOf(
                    "font-size: 28px; font-weight: 700; line-height: 1.3; letter-spacing: -0.02em; max-width: 26ch; font-family: 'IBM Plex Serif', Georgia, serif; letter-spacing: -0.015em",
                  )}
                >
                  {
                    `“${motivation}”`
                  }
                </div>
                {"\n"}
                <div
                  style={styleOf(
                    "width: 44px; height: 4px; border-radius: 2px; background: " +
                      v.accent,
                  )}
                ></div>
                {"\n"}
                <LandingStudyActions key={account.id} userId={account.id}
                  accent={v.accent} onAccent={v.onAccent} onBlocked={showGuard} />
              </div>
              {"\n"}
              <StudyProgress key={account.id} userId={account.id} />
            </div>
          </div>
        </div>
        {"\n\n"}
        {"\n"}
        <StudyResults key={account.id} />
        {"\n\n"}
        {"\n"}
        <LatestExamSets />
        <LatestPractice skill="READING" accent={v.accent} onBlocked={showGuard} />
        <LatestPractice skill="LISTENING" accent={v.accent} onBlocked={showGuard} />
        <LatestVocabulary key={account.id} />
        <section
          id={"bai-mau"}
          style={styleOf(
            "max-width: 1200px; margin: 0 auto; padding: 36px 24px",
          )}
        >
          {"\n"}
          <div
            style={styleOf(
              "display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 24px",
            )}
          >
            {"\n"}
            <div>
              {"\n"}
              <h2
                style={styleOf(
                  "margin: 0; font-size: 28px; line-height: 1.25; letter-spacing: -0.015em; font-family: 'IBM Plex Serif', Georgia, serif; letter-spacing: -0.015em",
                )}
              >
                {"Bài mẫu"}
              </h2>
              {"\n"}
              <p style={styleOf("margin: 4px 0 0; color: #706473")}>
                {
                  "Bài mẫu band 7.5+ theo đề thi thật, kèm dàn ý và mạch ý tưởng."
                }
              </p>
              {"\n"}
            </div>
            {"\n"}
            <a
              href="#SampleLibrary"
              style={styleOf(
                "display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 15px; color: #352637; text-decoration: none",
              )}
            >
              {"Xem thêm "}
              <svg
                width={"16"}
                height={"16"}
                viewBox={"0 0 24 24"}
                fill={"none"}
                stroke={"currentColor"}
                strokeWidth={"2.2"}
                strokeLinecap={"round"}
                strokeLinejoin={"round"}
              >
                <path d={"M9 6l6 6-6 6"}></path>
              </svg>
            </a>
            {"\n"}
          </div>
          {"\n"}
          <FeaturedSamples />
          {"\n"}
        </section>
        {"\n\n"}
        {"\n"}
        <DesktopRequiredDialog isOpen={guardOpen} onClose={() => setGuardOpen(false)} />
        <footer
          style={styleOf(
            "border-top: 1.5px solid #D6D4D0; background: #FAF9F5",
          )}
        >
          {"\n"}
          <div
            style={styleOf(
              "max-width: 1200px; margin: 0 auto; padding: 40px 24px 48px; display: flex; flex-wrap: wrap; gap: 28px",
            )}
          >
            {"\n"}
            <div style={styleOf("flex: 1.4 1 280px")}>
              {"\n"}
              <div
                style={styleOf(
                  "display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 18px",
                )}
              >
                <span
                  style={styleOf(
                    "width: 32px; height: 32px; border-radius: 10px; border: 1.5px solid #D6D4D0; box-sizing: border-box; background: " +
                      v.accent +
                      "; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px; color: " +
                      v.onAccent,
                  )}
                >
                  {"IS"}
                </span>
                <span>{"IELTSpace"}</span>
              </div>
              {"\n"}
              <p
                style={styleOf(
                  "margin: 14px 0 0; font-size: 13px; color: #706473; max-width: 36ch",
                )}
              >
                {
                  "Hệ thống luyện đề IELTS 4 kỹ năng."
                }
              </p>
              {"\n"}
            </div>
            {"\n"}
            <div style={styleOf("flex: 1 1 150px")}>
              {"\n"}
              <div
                style={styleOf(
                  "font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #706473; margin-bottom: 14px",
                )}
              >
                {"Luyện thi"}
              </div>
              {"\n"}
              <div
                style={styleOf(
                  "display: flex; flex-direction: column; gap: 10px; font-size: 14px",
                )}
              >
                <a
                  href={"#bo-de"}
                  style={styleOf("color: #4B3D4D; text-decoration: none")}
                >
                  {"Thư viện đề"}
                </a>
                <a
                  href={"#tu-vung"}
                  style={styleOf("color: #4B3D4D; text-decoration: none")}
                >
                  {"Thư viện từ vựng"}
                </a>
                <a
                  href={"#bai-mau"}
                  style={styleOf("color: #4B3D4D; text-decoration: none")}
                >
                  {"Bài mẫu"}
                </a>
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div style={styleOf("flex: 1 1 150px")}>
              {"\n"}
              <div
                style={styleOf(
                  "font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #706473; margin-bottom: 14px",
                )}
              >
                {"Tài khoản"}
              </div>
              {"\n"}
              <div
                style={styleOf(
                  "display: flex; flex-direction: column; gap: 10px; font-size: 14px",
                )}
              >
                <a
                  href={"#"}
                  style={styleOf("color: #4B3D4D; text-decoration: none")}
                >
                  {"Đăng ký"}
                </a>
                <a
                  href={"#"}
                  style={styleOf("color: #4B3D4D; text-decoration: none")}
                >
                  {"Đăng nhập"}
                </a>
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div style={styleOf("flex: 1 1 150px")}>
              {"\n"}
              <div
                style={styleOf(
                  "font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #706473; margin-bottom: 14px",
                )}
              >
                {"Hỗ trợ"}
              </div>
              {"\n"}
              <div
                style={styleOf(
                  "display: flex; flex-direction: column; gap: 10px; font-size: 14px",
                )}
              >
                <a
                  href={"#faq"}
                  style={styleOf("color: #4B3D4D; text-decoration: none")}
                >
                  {"Câu hỏi thường gặp"}
                </a>
                <a
                  href="#Profile?support=1"
                  style={styleOf("color: #4B3D4D; text-decoration: none")}
                >
                  {"Liên hệ"}
                </a>
              </div>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </footer>
        {"\n\n\n"}
      </div>
      {"\n"}
    </>
  );
}
