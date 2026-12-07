import { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const transactions = [
  { id: "1", title: "Coffee House", category: "Food & drink · Today", amount: "-$8.50", icon: "cafe-outline", color: "#F3E8DA" },
  { id: "2", title: "Demo salary", category: "Income · Yesterday", amount: "+$2,450.00", icon: "briefcase-outline", color: "#DDF4E9" },
  { id: "3", title: "Grocery Market", category: "Shopping · Dec 4", amount: "-$64.20", icon: "cart-outline", color: "#E8EAFE" },
  { id: "4", title: "Monthly subscription", category: "Bills · Dec 3", amount: "-$12.99", icon: "repeat-outline", color: "#FCE8E8" },
];

const money = (value: number) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD" });

function Action({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.action} onPress={onPress} activeOpacity={0.78}>
      <View style={styles.actionIcon}><Ionicons name={icon} size={21} color="#FFFFFF" /></View>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const [balance, setBalance] = useState(12840.65);
  const [notice, setNotice] = useState("");
  const [showBalance, setShowBalance] = useState(true);

  const simulate = (kind: "deposit" | "withdraw" | "transfer") => {
    if (kind === "deposit") {
      setBalance((current) => current + 250);
      setNotice("Demo deposit completed: +$250.00");
    } else if (kind === "withdraw") {
      setBalance((current) => Math.max(0, current - 50));
      setNotice("Demo withdrawal recorded: $50.00");
    } else {
      setNotice("Transfers are in demo mode. Add another demo user to continue.");
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Ionicons name="wallet" size={20} color="#FFFFFF" /></View>
            <View>
              <Text style={styles.brand}>demobank</Text>
              <Text style={styles.brandSub}>YOUR MONEY, SIMPLIFIED</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => setNotice("Profile settings will be available in the next build.")}>
            <Ionicons name="person-outline" size={20} color="#18243A" />
          </TouchableOpacity>
        </View>

        <View style={styles.demoBanner}>
          <Ionicons name="information-circle" size={16} color="#8B5B13" />
          <Text style={styles.demoBannerText}>DEMO ENVIRONMENT · No real money or banking services</Text>
        </View>

        <View style={styles.welcomeRow}>
          <View>
            <Text style={styles.eyebrow}>MONDAY, DECEMBER 7</Text>
            <Text style={styles.greeting}>Good morning, Alex</Text>
          </View>
          <View style={styles.status}><View style={styles.statusDot} /><Text style={styles.statusText}>Demo account</Text></View>
        </View>

        <View style={styles.balanceCard}>
          <View style={styles.balanceTop}>
            <Text style={styles.balanceCaption}>TOTAL DEMO BALANCE</Text>
            <TouchableOpacity onPress={() => setShowBalance((value) => !value)} hitSlop={10}>
              <Ionicons name={showBalance ? "eye-outline" : "eye-off-outline"} size={20} color="#C7D2E3" />
            </TouchableOpacity>
          </View>
          <Text style={styles.balance}>{showBalance ? money(balance) : "••••••••"}</Text>
          <View style={styles.accountRow}>
            <Text style={styles.accountText}>Everyday checking · USD</Text>
            <View style={styles.accountChip}><Text style={styles.accountChipText}>SIMULATED</Text></View>
          </View>
          <View style={styles.cardDivider} />
          <View style={styles.balanceBottom}>
            <View><Text style={styles.smallMuted}>ACCOUNT NUMBER</Text><Text style={styles.accountNumber}>••••  ••••  4821</Text></View>
            <TouchableOpacity onPress={() => setNotice("This is a fictional demo account number.")}><Ionicons name="copy-outline" size={18} color="#D9E2EF" /></TouchableOpacity>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Action icon="arrow-down-outline" label="Deposit" onPress={() => simulate("deposit")} />
          <Action icon="arrow-up-outline" label="Withdraw" onPress={() => simulate("withdraw")} />
          <Action icon="swap-horizontal-outline" label="Transfer" onPress={() => simulate("transfer")} />
          <Action icon="ellipsis-horizontal" label="More" onPress={() => setNotice("More demo banking tools are coming soon.")} />
        </View>

        {notice ? (
          <TouchableOpacity style={styles.notice} onPress={() => setNotice("")}>
            <Ionicons name="checkmark-circle-outline" size={18} color="#176B4B" />
            <Text style={styles.noticeText}>{notice}</Text>
            <Ionicons name="close" size={16} color="#176B4B" />
          </TouchableOpacity>
        ) : null}

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>Recent activity</Text><Text style={styles.sectionSub}>Your latest simulated transactions</Text></View>
          <TouchableOpacity onPress={() => setNotice("Full transaction history is coming soon.")}><Text style={styles.viewAll}>View all</Text></TouchableOpacity>
        </View>

        <View style={styles.transactionCard}>
          {transactions.map((item, index) => (
            <View key={item.id} style={[styles.transaction, index !== transactions.length - 1 && styles.transactionBorder]}>
              <View style={[styles.transactionIcon, { backgroundColor: item.color }]}>
                <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={19} color="#26344B" />
              </View>
              <View style={styles.transactionInfo}><Text style={styles.transactionTitle}>{item.title}</Text><Text style={styles.transactionCategory}>{item.category}</Text></View>
              <Text style={[styles.transactionAmount, item.amount.startsWith("+") && styles.positive]}>{item.amount}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footerNote}>
          <Ionicons name="shield-checkmark-outline" size={16} color="#7B8798" />
          <Text style={styles.footerText}>All balances and activity shown here are fictional sample data.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F5F7FA" },
  page: { width: "100%", maxWidth: 900, alignSelf: "center", paddingHorizontal: 22, paddingTop: 12, paddingBottom: 42 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#183B68", alignItems: "center", justifyContent: "center" },
  brand: { color: "#172B49", fontSize: 21, fontWeight: "800", letterSpacing: -0.7 },
  brandSub: { color: "#8A96A7", fontSize: 8, fontWeight: "700", letterSpacing: 1.35, marginTop: 1 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E7EBF1", alignItems: "center", justifyContent: "center" },
  demoBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FFF4DF", borderColor: "#F5E3BF", borderWidth: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 26 },
  demoBannerText: { color: "#8B5B13", fontSize: 10, fontWeight: "800", letterSpacing: 0.35, flexShrink: 1 },
  welcomeRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 16 },
  eyebrow: { color: "#8995A5", fontSize: 10, fontWeight: "700", letterSpacing: 1.1, marginBottom: 6 },
  greeting: { color: "#1C2D47", fontSize: 24, fontWeight: "800", letterSpacing: -0.8 },
  status: { flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 4 },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#D99A35" },
  statusText: { color: "#7A8799", fontSize: 11, fontWeight: "600" },
  balanceCard: { backgroundColor: "#173B68", borderRadius: 20, padding: 22, overflow: "hidden", shadowColor: "#173B68", shadowOpacity: 0.16, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  balanceTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  balanceCaption: { color: "#B7C8DD", fontSize: 10, fontWeight: "700", letterSpacing: 1.2 },
  balance: { color: "#FFFFFF", fontSize: 38, fontWeight: "800", letterSpacing: -1.5, marginTop: 10, marginBottom: 8 },
  accountRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  accountText: { color: "#D1DDEC", fontSize: 12 },
  accountChip: { backgroundColor: "rgba(255,255,255,0.14)", paddingHorizontal: 7, paddingVertical: 4, borderRadius: 5 },
  accountChipText: { color: "#FFFFFF", fontSize: 8, fontWeight: "800", letterSpacing: 0.7 },
  cardDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.17)", marginTop: 20, marginBottom: 15 },
  balanceBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  smallMuted: { color: "#A9BED6", fontSize: 8, fontWeight: "700", letterSpacing: 1 },
  accountNumber: { color: "#FFFFFF", fontSize: 13, fontWeight: "600", marginTop: 4, letterSpacing: 1.2 },
  actionsRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 24, marginBottom: 24 },
  action: { alignItems: "center", gap: 8, minWidth: 62 },
  actionIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: "#214D7C", alignItems: "center", justifyContent: "center" },
  actionLabel: { color: "#526176", fontSize: 11, fontWeight: "700" },
  notice: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: "#E6F5ED", borderRadius: 10, padding: 12, marginBottom: 22 },
  noticeText: { color: "#176B4B", fontSize: 12, flex: 1, fontWeight: "600" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14, marginTop: 4 },
  sectionTitle: { color: "#1D2E47", fontSize: 18, fontWeight: "800", letterSpacing: -0.4 },
  sectionSub: { color: "#8A96A7", fontSize: 11, marginTop: 4 },
  viewAll: { color: "#285A91", fontSize: 12, fontWeight: "700" },
  transactionCard: { backgroundColor: "#FFFFFF", borderRadius: 16, paddingHorizontal: 15, borderWidth: 1, borderColor: "#EDF0F4" },
  transaction: { flexDirection: "row", alignItems: "center", paddingVertical: 15, gap: 12 },
  transactionBorder: { borderBottomWidth: 1, borderBottomColor: "#F0F2F5" },
  transactionIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  transactionInfo: { flex: 1 },
  transactionTitle: { color: "#25354D", fontSize: 13, fontWeight: "700" },
  transactionCategory: { color: "#96A0AE", fontSize: 10, marginTop: 4 },
  transactionAmount: { color: "#26364C", fontSize: 13, fontWeight: "800" },
  positive: { color: "#16845B" },
  footerNote: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 22 },
  footerText: { color: "#8B96A5", fontSize: 10, textAlign: "center" }
});
