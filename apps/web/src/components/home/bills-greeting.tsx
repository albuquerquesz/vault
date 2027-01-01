import { Mascot } from "@/components/brand/mascot";
import { getMascotExpression } from "@/components/brand/mascot-expression";
import { Money } from "@/components/shared/money";
import { Strong } from "@/components/shared/panels";
import { type BillsNotice, getCardBillsText } from "./bills-notice";

function NoticeText({ notice, hasTarget }: { notice: BillsNotice; hasTarget: boolean }) {
	if (notice.kind === "paid") {
		return notice.areCardsKnown
			? "Contas fixas pagas. Nenhuma fatura fechada em aberto."
			: "Contas fixas pagas.";
	}
	if (notice.kind === "cards") {
		return `${notice.hasPaid ? "Contas fixas pagas. " : ""}${getCardBillsText(notice.cards)}`;
	}

	return (
		<>
			<Strong>
				<Money className="[&_span]:text-[1em]" value={notice.amount} />
			</Strong>{" "}
			em contas fixas {notice.kind === "overdue" ? "já vencidas" : `até o dia ${notice.lastDay}`}.
			{/* The amount below only counts what was already spent. */}
			{hasTarget ? " Ainda não descontei." : null}
		</>
	);
}

/** The owl resting on the first card, next to what it has to say about the bills. */
export function BillsGreeting({
	notice,
	hasTarget,
}: {
	notice: BillsNotice;
	hasTarget: boolean;
}) {
	return (
		<div className="-mb-3 flex h-[116px] items-center justify-between gap-2 pl-[6px] pr-3.5 min-[380px]:pl-2 lg:-mb-4 lg:px-[26px]">
			<p className="max-w-[206px] text-[1.1875rem] leading-[1.28] text-pretty text-muted-foreground lg:max-w-none">
				<NoticeText hasTarget={hasTarget} notice={notice} />
			</p>
			<Mascot
				className="size-[104px] self-end min-[380px]:size-28"
				crop="perched"
				expression={getMascotExpression("daily")}
			/>
		</div>
	);
}
