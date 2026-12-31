"use client";

import Link from "next/link";
import { Coins } from "lucide-react";
import Money from "./Money";
import { useMoney } from "./useWallet";
import shelf from "./Shelf.module.css";
import styles from "./WalletButton.module.css";

/** One's Pokédollars in the header, on the way to the market. Only there while prices are in them. */
export default function WalletButton() {
  const money = useMoney();
  return money === undefined ? null : <Link href="/market" data-wallet className={`${shelf.tool} ${styles.wallet}`} aria-label="Your Pokédollars, to the market"><Coins size={20} aria-hidden /><Money of={money} short /></Link>;
}
