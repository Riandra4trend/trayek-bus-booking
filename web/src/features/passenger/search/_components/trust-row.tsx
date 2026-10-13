import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { ICON, Icon, type TIconName } from "../../../../components/icon";
import { SEARCH_MESSAGE } from "../../../../messages/search/message";

const ITEMS: readonly { icon: TIconName; text: string }[] = [
	{ icon: ICON.QR, text: SEARCH_MESSAGE.TRUST_PAYMENT },
	{ icon: ICON.SHIELD, text: SEARCH_MESSAGE.TRUST_TICKET },
	{ icon: ICON.CLOCK, text: SEARCH_MESSAGE.TRUST_HOLD },
];

export const TrustRow: FC = (): ReactElement => (
	<ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
		{A.map(ITEMS, (item) => (
			<li
				key={item.text}
				className="flex items-center gap-3 rounded-field bg-primary-soft/70 px-4 py-3 text-sm font-medium text-primary"
			>
				<Icon name={item.icon} className="h-5 w-5 shrink-0" />
				{item.text}
			</li>
		))}
	</ul>
);
