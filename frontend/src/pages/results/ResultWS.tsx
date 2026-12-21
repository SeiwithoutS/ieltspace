import { useEffect, useMemo, useRef, useState } from "react";
import AttemptFinalizing from "../../components/attempts/AttemptFinalizing";
import PageLink from "../../components/navigation/PageLink";
import AiFeedbackBody, {
	savedTranscripts,
} from "../../components/grading/AiFeedbackJob";
import BandAchievement from "../../components/results/BandAchievement";
import ResultHeader from "../../components/results/ResultHeader";
import ResultPage from "../../components/results/ResultPage";
import ResultPane from "../../components/results/ResultPane";
import ResultStats from "../../components/results/ResultStats";
import SubmissionPanel from "../../components/results/SubmissionPanel";
import {
	resultButton,
	resultCard,
	resultDark,
	resultMuted,
	resultOutline,
	resultRowLine,
} from "../../components/results/result-ui";
import { ConfirmDialog, Icon } from "../../components/shared/ui";
import {
	errorStatus,
	getRecordingUrl,
	requestGrading,
} from "../../lib/attempts/skill-attempts-api";
import { recordingErrorMessage } from "../../lib/attempts/recording-download";
import {
	aiBandView,
	savedAiScores,
	partialBandLabel,
	pickBandView,
	teacherBandView,
} from "../../lib/grading/band-summary";
import {
	cancellationText,
	formatGradingDate,
	gradingSkillName,
	gradingStatusName,
} from "../../lib/grading/grading";
import { expiredNotices } from "../../lib/attempts/use-attempt-finalizer";
import {
	getLearnerReview,
	hasReviewContent,
	initials,
	reviewRecordings,
	sectionLabel,
	type ReviewDetails,
} from "../../lib/grading/review";
import { useAiFeedback } from "../../lib/grading/use-ai-feedback";
import { wsSectionsLabel } from "../../lib/learner/ws-history";

const forms = { ACADEMIC: "Academic", GENERAL: "General Training" } as const;
const dateTime = (value: string | null) =>
	value
		? new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
		: "—";

/** Kết quả Writing/Speaking của một lượt: điểm (Giáo viên hoặc AI), nhận xét và bài đã làm. */
export default function ResultWS({
	attemptId: routeAttempt,
}: {
	attemptId?: string;
}) {
	// Chốt xong, mã lượt được ghi vào URL bằng replaceState (App chưa thấy), nên đọc lại URL khi trang được gắn lại.
	const [saved, setSaved] = useState<string | undefined>(
		() =>
			new URLSearchParams(location.hash.split("?")[1]).get("attempt") ??
			undefined,
	);
	const attemptId = routeAttempt ?? saved;
	const [data, setData] = useState<ReviewDetails>();
	const [error, setError] = useState("");
	const [retry, setRetry] = useState(0);
	// Câu/Task không lưu được vì quá giờ (URL ghi lại khi chốt bài).
	const expiredIds = useMemo(
		() =>
			(new URLSearchParams(location.hash.split("?")[1]).get("expired") ?? "")
				.split(",")
				.filter(Boolean),
		[attemptId],
	);
	useEffect(() => {
		if (!attemptId) return;
		let active = true;
		setError("");
		getLearnerReview(attemptId)
			.then((detail) => {
				if (active) setData(detail);
			})
			.catch((failure: Error) => {
				if (active) setError(failure.message || "Chưa tải được kết quả.");
			});
		return () => {
			active = false;
		};
	}, [attemptId, retry]);

	// Vừa nộp bài mà chưa chốt trên máy chủ (hoặc bài làm thử): hiện trạng thái lưu bài, chốt xong chuyển sang kết quả.
	if (!attemptId) {
		const query = new URLSearchParams(location.hash.split("?")[1]);
		if (query.get("examId") || query.get("sample") === "1")
			return <AttemptFinalizing onSaved={setSaved} />;
	}
	if (!data || data.attemptId !== attemptId) {
		return (
			<ResultPage maxWidth={1200}>
				<div
					role={error ? "alert" : "status"}
					className="flex flex-col items-start gap-3"
				>
					{error ||
						(attemptId
							? "Đang tải kết quả…"
							: "Chọn một bài trong lịch sử luyện tập.")}
					{error && attemptId && (
						<button
							type="button"
							className={resultButton + resultOutline}
							onClick={() => setRetry((value) => value + 1)}
						>
							Thử lại
						</button>
					)}
					<PageLink
						page="PracticeHistory"
						query="tab=ws"
						className={resultButton + resultOutline}
					>
						Quay lại lịch sử
					</PageLink>
				</div>
			</ResultPage>
		);
	}
	return (
		<ResultWSBody
			key={data.attemptId}
			data={data}
			expiredIds={expiredIds}
			reload={() =>
				void getLearnerReview(data.attemptId)
					.then(setData)
					.catch(() => undefined)
			}
		/>
	);
}

function ResultWSBody({
	data,
	reload,
	expiredIds,
}: {
	data: ReviewDetails;
	reload: () => void;
	expiredIds: string[];
}) {
	const [confirmTeacher, setConfirmTeacher] = useState(false);
	const [sendingTeacher, setSendingTeacher] = useState(false);
	const [teacherError, setTeacherError] = useState("");
	const [notice, setNotice] = useState("");
	const teacherRequest = useRef(false);

	const writing = data.skill === "WRITING";
	const skill = gradingSkillName[data.skill];
	const available = hasReviewContent(data.contentStatus);
	const hasContent =
		available && (writing ? data.texts.length > 0 : data.recordings.length > 0);
	const aiAvailable = data.mode === "PRACTICE";
	const feedback = useAiFeedback(
		data.attemptId,
		writing,
		hasContent,
		aiAvailable,
	);
	const { main, balance } = feedback;
	const review = data.review;
	const sectionNumbers = data.sections.map((section) => section.number);
	const scope = wsSectionsLabel(skill, sectionNumbers) ?? "—";
	const canSendTeacher =
		hasContent && (data.status === null || data.status === "CANCELLED");

	const result = savedAiScores(main.job, feedback.legacyAudio);
	const bandView = useMemo(
		() =>
			pickBandView(
				review
					? teacherBandView(
							review,
							data.rubric?.criteria ?? [],
							data.rubric?.scope === "SECTION"
								? partialBandLabel(writing, sectionNumbers)
								: undefined,
						)
					: null,
				result ? aiBandView(result, writing) : null,
			),
		[review, data.rubric, result, writing, sectionNumbers.join()],
	);
	const transcripts = savedTranscripts(feedback);
	const usedCredit =
		data.creditType === "FREE_WEEKLY"
			? "lượt miễn phí"
			: data.creditType === "BONUS"
				? "lượt bonus"
				: null;

	const jobStatus = main.job?.status;
	const hasRetainedFeedback =
		(main.job?.status === "EXPIRED" && main.job.retainedFeedback) ||
		(feedback.legacyAudio?.status === "EXPIRED" && feedback.legacyAudio.retainedFeedback);
	const aiRunning =
		main.sending ||
		jobStatus === "QUEUED" ||
		jobStatus === "PROCESSING" ||
		jobStatus === "RETRY_SCHEDULED";
	const aiFinished =
		jobStatus === "COMPLETED" ||
		jobStatus === "INSUFFICIENT_EVIDENCE" ||
		jobStatus === "EXPIRED";
	const showAi =
		aiAvailable &&
		hasContent &&
		!aiFinished &&
		!(jobStatus === "FAILED" && !main.retryFailedAt);
	const aiReady =
		!main.reading && !main.readError && (main.canSend || !!main.retryFailedAt);

	function openTeacherGrading() {
		setTeacherError("");
		setConfirmTeacher(true);
	}

	async function sendTeacherGrading() {
		if (!canSendTeacher || teacherRequest.current) return;
		teacherRequest.current = true;
		setSendingTeacher(true);
		setTeacherError("");
		try {
			const sent = await requestGrading(
				data.attemptId,
				data.status === "CANCELLED" ? (data.requestId ?? undefined) : undefined,
			);
			setConfirmTeacher(false);
			setNotice(
				`Đã gửi yêu cầu chấm cho Giáo viên · ${gradingStatusName[sent.status]}.`,
			);
			balance.reload();
			reload();
		} catch (failure) {
			setTeacherError(
				errorStatus(failure) === 410
					? "Nội dung bài đã hết hạn lưu."
					: failure instanceof Error && failure.message
						? failure.message
						: "Chưa gửi được yêu cầu chấm.",
			);
		} finally {
			teacherRequest.current = false;
			setSendingTeacher(false);
		}
	}

	const credits = balance.credits;
	const statusLine = review
		? `Giáo viên${data.teacher ? ` ${data.teacher}` : ""} công bố ${formatGradingDate(review.publishedAt ?? review.updatedAt)}`
		: data.status
			? `Yêu cầu chấm Giáo viên: ${gradingStatusName[data.status]}`
			: null;

	return (
		<ResultPage maxWidth={1200}>
			<ResultHeader
				breadcrumb={
					<>
						<PageLink
							page="PracticeHistory"
							query="tab=ws"
							className={"no-underline " + resultMuted}
						>
							Lịch sử luyện tập
						</PageLink>
						{` / Writing và Speaking / ${data.title}`}
					</>
				}
				title={`Kết quả ${skill} · ${scope}`}
				subtitle={data.title}
				actions={
					<>
						{showAi && (
							<button
								type="button"
								disabled={!aiReady || aiRunning}
								onClick={() => void main.submit()}
								className={
									resultButton +
									resultDark +
									" cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
								}
							>
								<Icon name="sparkles" size={16} />
								{aiRunning
									? "AI đang chấm…"
									: main.retryFailedAt
										? "Chấm lại bằng AI"
										: "Chấm bằng AI"}
							</button>
						)}
						{canSendTeacher && (
							<button
								type="button"
								onClick={openTeacherGrading}
								disabled={sendingTeacher}
								className={
									resultButton +
									resultOutline +
									" cursor-pointer disabled:opacity-60"
								}
							>
								<Icon name="send" size={16} />
								Gửi Giáo viên chấm
							</button>
						)}
						<PageLink
							page="PracticeHistory"
							query="tab=ws"
							className={resultButton + resultOutline}
						>
							Quay lại lịch sử
						</PageLink>
					</>
				}
			/>
			{(showAi || canSendTeacher) && credits && (
				<p className={"m-0 [font-size:13px] " + resultMuted}>
					Còn {credits.free.count} lượt tuần và {credits.bonus.count} lượt
					bonus, dùng chung cho chấm AI và Giáo viên.
					{main.exhausted && " Bạn đã hết lượt chấm."}
				</p>
			)}
			{notice && (
				<p role="status" className="m-0 [font-size:14px]">
					{notice}
				</p>
			)}
			{expiredNotices(expiredIds, writing).map((text) => (
				<p key={text} role="status" className="m-0 [font-size:14px]">
					{text}
				</p>
			))}

			<div className={resultCard + " overflow-hidden"}>
				<ResultStats
					stats={[
						{ label: "Bộ đề", value: data.title, tone: "sky" },
						{
							label: "Kỹ năng",
							value: data.form ? `${skill} · ${forms[data.form]}` : skill,
							tone: "lavender",
						},
						{ label: "Phạm vi", value: scope, tone: "mint" },
						{
							label: "Hoàn thành",
							value: dateTime(data.completedAt),
							tone: "butter",
						},
						{
							label: "Chế độ",
							value: data.mode === "REAL" ? "Thi thật" : "Practice",
							sub:
								data.mode === "REAL"
									? "Không có chấm AI"
									: "Có chấm AI tham khảo",
							tone: "sky",
						},
					]}
				/>
			</div>

			<BandAchievement
				view={bandView}
				caption={`${skill} · ${scope}`}
				footer={statusLine}
				empty={
					aiAvailable && hasContent
						? writing
							? "Chưa có điểm. Bấm “Chấm bằng AI” để nhận band tham khảo, hoặc gửi Giáo viên chấm."
							: "AI chấm từ vựng và ngữ pháp từ bản chép lời. Gửi Giáo viên chấm để nhận điểm đủ bốn tiêu chí."
						: "Chưa có điểm cho bài này."
				}
			/>

			{review && (
				<ResultPane title="Nhận xét của Giáo viên">
					<div className="flex flex-col gap-3 [padding:0_24px_22px]">
						<div className="flex items-center [gap:10px]">
							<span className="inline-flex h-9 w-9 items-center justify-center [border-radius:50%] [border:1.5px_solid_var(--attempt-line-d6d4d0)] [background:var(--attempt-bg-c5cef5)] font-bold [font-size:14px]">
								{data.teacher ? initials(data.teacher) : "GV"}
							</span>
							<div>
								<div className="font-semibold">
									{data.teacher ?? "Giáo viên"}
								</div>
								{review.publishedAt && (
									<div className={"[font-size:13px] " + resultMuted}>
										Công bố {formatGradingDate(review.publishedAt)}
									</div>
								)}
							</div>
						</div>
						<div className="[font-size:14px] [color:var(--attempt-text-4b3d4d)] whitespace-pre-wrap break-words">
							{review.generalComment || "—"}
						</div>
						{review.scores.some((score) => score.comment) && (
							<div>
								{review.scores
									.filter((score) => score.comment)
									.map((score) => {
										const criterion = data.rubric?.criteria.find(
											(item) => item.id === score.criterionId,
										);
										const section = data.sections.find(
											(item) => item.id === score.sectionId,
										);
										return (
											<div
												key={`${score.sectionId}:${score.criterionId}`}
												className={resultRowLine + " [padding:10px_0]"}
											>
												<div className="flex justify-between gap-3 font-semibold">
													<span>
														{section && data.sections.length > 1
															? `${sectionLabel(data.skill, section.number)} · `
															: ""}
														{criterion?.name ?? "Tiêu chí"}
													</span>
													<span className="tabular-nums">
														{score.score.toFixed(1)}
													</span>
												</div>
												<div className={"[font-size:13px] " + resultMuted}>
													{score.comment}
												</div>
											</div>
										);
									})}
							</div>
						)}
					</div>
				</ResultPane>
			)}

			{aiAvailable && (hasContent || hasRetainedFeedback) && (
				<section
					className="grid min-w-0 gap-3"
					aria-labelledby="ai-feedback-heading"
				>
					<h2
						id="ai-feedback-heading"
						className="m-0 [font-size:18px] font-semibold"
					>
						Nhận xét chi tiết của AI
					</h2>
					<AiFeedbackBody
						attempt={data.attemptId}
						feedback={feedback}
						writing={writing}
						hasContent={hasContent}
						showBand={!hasContent && !!review}
						onTeacherGrading={canSendTeacher ? openTeacherGrading : undefined}
					/>
				</section>
			)}

			<SubmissionPanel
				skill={data.skill}
				available={available}
				texts={data.texts}
				recordings={reviewRecordings(data.recordings)}
				transcripts={transcripts}
				loadAudio={async (id) => {
					try {
						return (await getRecordingUrl(data.attemptId, id)).url;
					} catch (failure) {
						throw new Error(recordingErrorMessage(failure));
					}
				}}
			/>

			{(data.requestedAt || data.cancelledAt) && (
				<p className={"m-0 [font-size:13px] " + resultMuted}>
					{data.requestedAt &&
						`Gửi yêu cầu chấm ${formatGradingDate(data.requestedAt)}${usedCredit ? ` (dùng ${usedCredit})` : ""}. `}
					{data.cancelledAt &&
						`Yêu cầu bị hủy ${formatGradingDate(data.cancelledAt)}: ${cancellationText(data.cancelReason)}`}
				</p>
			)}

			<ConfirmDialog
				open={confirmTeacher}
				onClose={() => {
					if (!teacherRequest.current) setConfirmTeacher(false);
				}}
				label="Gửi Giáo viên chấm"
				title="Gửi Giáo viên chấm"
				icon={<Icon name="send" size={20} />}
				confirmLabel={sendingTeacher ? "Đang gửi…" : "Gửi yêu cầu"}
				confirmDisabled={sendingTeacher}
				onConfirm={() => void sendTeacherGrading()}
			>
				Bài “{data.title}” sẽ được gửi cho Giáo viên chấm và dùng một lượt chấm,
				theo quy định lượt miễn phí hằng tuần (lượt miễn phí dùng chung Writing
				và Speaking, không cộng dồn; lượt bonus nếu có). Hệ thống kiểm tra lượt
				còn lại khi bạn gửi.
				{teacherError && (
					<p role="alert" className="mt-2 text-[var(--ui-danger)]">
						{teacherError}
					</p>
				)}
			</ConfirmDialog>
		</ResultPage>
	);
}
