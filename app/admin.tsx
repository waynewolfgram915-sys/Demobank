import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

type Row = { [key: string]: any };
const usd = (c: number) => (Number(c || 0) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const cents = (v: string) => { const n = Number(v); if (!Number.isFinite(n) || n <= 0) throw new Error("Enter a valid amount."); return Math.round(n * 100); };
const dateLabel = (v: string) => new Date(v).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

const creditDescriptions = [
  "ATM cash deposit",
  "Cash deposit",
  "Branch deposit",
  "Mobile check deposit",
  "Direct deposit - payroll",
  "Direct deposit - benefits",
  "ACH credit",
  "Incoming wire transfer",
  "Incoming account transfer",
  "Person-to-person payment received",
  "Card purchase refund",
  "Merchant refund",
  "Bill payment refund",
  "Interest payment",
  "Rewards credit",
  "Fee reversal",
  "Account adjustment"
];

export default function AdminScreen() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<Row[]>([]);
  const [selectedAccount, setSelectedAccount] = useState("");
  const [amount, setAmount] = useState("100.00");
  const [description, setDescription] = useState("Account credit");
  const [descriptionMenuOpen, setDescriptionMenuOpen] = useState(false);
  const [pending, setPending] = useState<Row[]>([]);
  const [images, setImages] = useState<Record<string, { front: string; back: string }>>({});

  const say = (message: string, isError = false) => { setNotice(message); setError(isError); };
  const verifyAdmin = useCallback(async (current: Session | null) => {
    setChecking(true);
    if (!current) { setAuthorized(false); setChecking(false); return; }
    const { data, error: rpcError } = await supabase.rpc("is_demo_admin");
    setAuthorized(!rpcError && data === true);
    if (rpcError) say(rpcError.message, true);
    setChecking(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); void verifyAdmin(data.session); });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); void verifyAdmin(next); });
    return () => data.subscription.unsubscribe();
  }, [verifyAdmin]);

  const loadAdminData = useCallback(async () => {
    const [customerResult, checkResult] = await Promise.all([
      supabase.rpc("admin_list_customers", { p_search: search.trim() || null }),
      supabase.rpc("admin_list_pending_check_deposits")
    ]);
    if (customerResult.error) throw customerResult.error;
    if (checkResult.error) throw checkResult.error;
    setCustomers((customerResult.data || []) as Row[]);
    const rows = (checkResult.data || []) as Row[];
    setPending(rows);
    const signed = await Promise.all(rows.map(async (d) => {
      const [front, back] = await Promise.all([
        supabase.storage.from("demo-check-deposits").createSignedUrl(d.image_path + "/front.jpg", 3600),
        supabase.storage.from("demo-check-deposits").createSignedUrl(d.image_path + "/back.jpg", 3600)
      ]);
      return [d.deposit_id, { front: front.data?.signedUrl || "", back: back.data?.signedUrl || "" }] as const;
    }));
    setImages(Object.fromEntries(signed));
  }, [search]);

  useEffect(() => { if (authorized) loadAdminData().catch((e) => say(e instanceof Error ? e.message : "Unable to load administration.", true)); }, [authorized, loadAdminData]);

  const run = async (fn: () => Promise<void>, success: string) => {
    setBusy(true); say("");
    try { await fn(); say(success); }
    catch (e) { say(e instanceof Error ? e.message : "The operation could not be completed.", true); }
    finally { setBusy(false); }
  };

  const signIn = () => run(async () => {
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) throw signInError;
    if (!data.session) throw new Error("Unable to establish a session.");
    setSession(data.session);
    const { data: admin, error: adminError } = await supabase.rpc("is_demo_admin");
    if (adminError) throw adminError;
    if (admin !== true) { await supabase.auth.signOut(); setSession(null); throw new Error("Administrator access is not enabled for this account."); }
    setAuthorized(true);
  }, "Signed in.");

  const creditAccount = () => run(async () => {
    if (!selectedAccount) throw new Error("Select a customer account first.");
    const { error: rpcError } = await supabase.rpc("admin_credit_account", {
      p_account_id: selectedAccount, p_amount_cents: cents(amount), p_description: description.trim() || "Account credit"
    });
    if (rpcError) throw rpcError;
    await loadAdminData();
  }, "Account credited. The customer’s transaction history has been updated.");

  const reviewCheck = (d: Row, decision: "post" | "reject") => run(async () => {
    const { error: rpcError } = await supabase.rpc("process_demo_check_deposit", { p_deposit_id: d.deposit_id, p_decision: decision });
    if (rpcError) throw rpcError;
    await loadAdminData();
  }, decision === "post" ? "Mobile deposit approved and posted." : "Mobile deposit rejected.");

  if (checking) return <SafeAreaView style={s.safe}><View style={s.center}><ActivityIndicator size="large" color="#174A78" /><Text style={s.muted}>Checking administrator access…</Text></View></SafeAreaView>;

  if (!session || !authorized) return <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <View style={s.header}><View style={s.logo}><Text style={s.logoLetter}>A</Text></View><View><Text style={s.brand}>AUREVIA</Text><Text style={s.eyebrow}>BANK · ADMINISTRATION</Text></View></View>
    <View style={s.panel}><Text style={s.title}>Administrator sign in</Text><Text style={s.muted}>Sign in with your authorized administrator account to continue.</Text>
      <Text style={s.label}>EMAIL ADDRESS</Text><TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={s.input} placeholder="Administrator email" />
      <Text style={s.label}>PASSWORD</Text><TextInput value={password} onChangeText={setPassword} secureTextEntry style={s.input} placeholder="Password" />
      <TouchableOpacity disabled={busy} onPress={signIn} style={s.primary}><Text style={s.primaryText}>{busy ? "Please wait…" : "Sign in"}</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => router.replace("/")} style={s.secondary}><Text style={s.secondaryText}>Return to banking</Text></TouchableOpacity>
    </View>
    {!!notice && <Text style={[s.notice, error && s.error]}>{notice}</Text>}
  </ScrollView></SafeAreaView>;

  return <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <View style={s.topRow}><View style={{flexDirection:"row",alignItems:"center",gap:10}}><View style={s.logo}><Text style={s.logoLetter}>A</Text></View><View><Text style={s.brand}>AUREVIA</Text><Text style={s.eyebrow}>BANK · ADMINISTRATION</Text></View></View><TouchableOpacity onPress={() => supabase.auth.signOut()}><Text style={s.secondaryText}>Sign out</Text></TouchableOpacity></View>
    <Text style={s.title}>Admin dashboard</Text><Text style={s.muted}>Customer account management and deposit review.</Text>
    {!!notice && <Text style={[s.notice, error && s.error]}>{notice}</Text>}
    <View style={s.panel}><Text style={s.heading}>Customer account credit</Text><Text style={s.label}>SEARCH CUSTOMERS</Text>
      <TextInput value={search} onChangeText={setSearch} placeholder="Name, email or account number" style={s.input} />
      <TouchableOpacity disabled={busy} onPress={() => run(loadAdminData, "Customer list refreshed.")} style={s.secondary}><Text style={s.secondaryText}>Search customers</Text></TouchableOpacity>
      {customers.map((customer) => <TouchableOpacity key={customer.account_id} onPress={() => setSelectedAccount(customer.account_id)} style={[s.customer, selectedAccount === customer.account_id && s.selected]}>
        <View style={{ flex: 1 }}><Text style={s.customerName}>{customer.display_name || "Customer"}</Text><Text style={s.muted}>{customer.email}</Text><Text style={s.muted}>{customer.account_name} · {customer.account_number} · {String(customer.status).toUpperCase()}</Text></View>
        <Text style={s.balance}>{usd(customer.balance_cents)}</Text>
      </TouchableOpacity>)}
      <Text style={s.label}>CREDIT AMOUNT (USD)</Text><TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" style={s.input} />
      <Text style={s.label}>TRANSACTION DESCRIPTION</Text>
      <TouchableOpacity onPress={() => setDescriptionMenuOpen((open) => !open)} style={s.dropdown}>
        <Text style={s.dropdownValue}>{description || "Choose a transaction description"}</Text>
        <Text style={s.dropdownChevron}>{descriptionMenuOpen ? "▲" : "▼"}</Text>
      </TouchableOpacity>
      {descriptionMenuOpen && <View style={s.dropdownMenu}>
        {creditDescriptions.map((item) => <TouchableOpacity key={item} onPress={() => { setDescription(item); setDescriptionMenuOpen(false); }} style={s.dropdownOption}>
          <Text style={s.dropdownOptionText}>{item}</Text>
          {description === item && <Text style={s.dropdownCheck}>✓</Text>}
        </TouchableOpacity>)}
        <TouchableOpacity onPress={() => { setDescription(""); setDescriptionMenuOpen(false); }} style={s.dropdownOption}>
          <Text style={s.dropdownOptionText}>Other - enter custom description</Text>
        </TouchableOpacity>
      </View>}
      <Text style={s.label}>DESCRIPTION (EDITABLE)</Text>
      <TextInput value={description} onChangeText={setDescription} style={s.input} placeholder="Type a custom transaction description" />
      <TouchableOpacity disabled={busy} onPress={creditAccount} style={s.primary}><Text style={s.primaryText}>{busy ? "Processing…" : "Credit selected account"}</Text></TouchableOpacity>
    </View>
    <View style={s.sectionRow}><Text style={s.heading}>Pending mobile deposits</Text><TouchableOpacity onPress={() => run(loadAdminData, "Deposit queue refreshed.")}><Text style={s.secondaryText}>Refresh</Text></TouchableOpacity></View>
    {!pending.length && <Text style={s.muted}>There are no pending deposits.</Text>}
    {pending.map((d) => <View key={d.deposit_id} style={s.panel}>
      <Text style={s.customerName}>{d.display_name || "Customer"} · {usd(d.amount_cents)}</Text>
      <Text style={s.muted}>{d.email} · Account {d.account_number} · Check {d.check_number}</Text><Text style={s.muted}>{dateLabel(d.created_at)}</Text>
      {!!images[d.deposit_id]?.front && <Image source={{ uri: images[d.deposit_id].front }} style={s.checkImage} resizeMode="contain" />}
      {!!images[d.deposit_id]?.back && <Image source={{ uri: images[d.deposit_id].back }} style={s.checkImage} resizeMode="contain" />}
      <View style={s.actions}><TouchableOpacity disabled={busy} onPress={() => reviewCheck(d, "post")} style={s.primarySmall}><Text style={s.primaryText}>Approve and post</Text></TouchableOpacity><TouchableOpacity disabled={busy} onPress={() => reviewCheck(d, "reject")} style={s.reject}><Text style={s.rejectText}>Reject</Text></TouchableOpacity></View>
    </View>)}
    <TouchableOpacity onPress={() => router.replace("/")} style={s.footerLink}><Text style={s.secondaryText}>Return to banking</Text></TouchableOpacity>
  </ScrollView></SafeAreaView>;
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#F2F5F9"},
  page:{paddingHorizontal:18,paddingTop:16,paddingBottom:48,maxWidth:900,width:"100%",alignSelf:"center"},
  center:{flex:1,alignItems:"center",justifyContent:"center",gap:12},
  header:{paddingVertical:24,marginBottom:18,flexDirection:"row",alignItems:"center",gap:12},
  topRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingVertical:15,marginBottom:16},
  logo:{width:44,height:44,borderRadius:14,backgroundColor:"#102D4F",alignItems:"center",justifyContent:"center"},\n  logoLetter:{fontFamily:"Georgia",fontSize:33,fontWeight:"700",color:"#E3B75F",lineHeight:40},\n  brand:{color:"#122B49",fontSize:25,fontWeight:"700",letterSpacing:1.1,fontFamily:"Georgia"},
  eyebrow:{color:"#8492A5",fontSize:9,fontWeight:"900",letterSpacing:1.8,marginTop:3},
  title:{color:"#172D49",fontSize:28,fontWeight:"900",marginBottom:7,letterSpacing:-0.7},
  heading:{color:"#1B3552",fontSize:19,fontWeight:"900",letterSpacing:-0.3},
  muted:{color:"#78899D",fontSize:12,lineHeight:19,marginTop:5},
  panel:{backgroundColor:"#FFFFFF",borderRadius:20,padding:19,marginTop:16,borderWidth:1,borderColor:"#E4EAF1",shadowColor:"#193653",shadowOpacity:0.045,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:2},
  label:{color:"#718197",fontSize:10,fontWeight:"900",letterSpacing:1.15,marginTop:18,marginBottom:8},
  input:{backgroundColor:"#F7F9FC",borderWidth:1,borderColor:"#DFE7EF",borderRadius:13,paddingHorizontal:14,paddingVertical:14,color:"#172B43",fontSize:15},
  dropdown:{backgroundColor:"#F7F9FC",borderWidth:1,borderColor:"#DFE7EF",borderRadius:13,paddingHorizontal:14,paddingVertical:16,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  dropdownValue:{color:"#172B43",fontSize:15,flex:1},
  dropdownChevron:{color:"#526D8B",fontSize:12,fontWeight:"900",marginLeft:10},
  dropdownMenu:{marginTop:7,borderWidth:1,borderColor:"#DFE7EF",borderRadius:13,backgroundColor:"#FFFFFF",overflow:"hidden"},
  dropdownOption:{paddingHorizontal:14,paddingVertical:13,borderBottomWidth:1,borderBottomColor:"#EDF1F5",flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  dropdownOptionText:{color:"#263F5C",fontSize:14,flex:1},
  dropdownCheck:{color:"#1C6A50",fontWeight:"900",marginLeft:10},
  primary:{backgroundColor:"#173B68",borderRadius:13,padding:16,alignItems:"center",marginTop:16,shadowColor:"#173B68",shadowOpacity:0.15,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:3},
  primaryText:{color:"#FFFFFF",fontWeight:"900",fontSize:14},
  secondary:{padding:13,alignItems:"center",marginTop:9,backgroundColor:"#EAF1F8",borderRadius:12},
  secondaryText:{color:"#214D7C",fontWeight:"900",fontSize:13},
  notice:{color:"#176344",backgroundColor:"#E8F5EF",padding:12,borderRadius:12,marginTop:13,fontSize:13,fontWeight:"700"},
  error:{color:"#9B2C2C",backgroundColor:"#FCEEEE"},
  customer:{flexDirection:"row",alignItems:"center",gap:12,padding:14,borderRadius:14,borderWidth:1,borderColor:"#E7EDF4",marginTop:10,backgroundColor:"#FBFCFE"},
  selected:{borderColor:"#5A86B1",backgroundColor:"#EEF5FC"},
  customerName:{color:"#1B3552",fontSize:14,fontWeight:"900"},
  balance:{color:"#183F68",fontSize:14,fontWeight:"900"},
  sectionRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:28,marginBottom:8},
  checkImage:{width:"100%",height:190,marginTop:13,backgroundColor:"#F4F7FB",borderRadius:13,borderWidth:1,borderColor:"#E5EAF0"},
  actions:{flexDirection:"row",gap:10,marginTop:16},
  primarySmall:{backgroundColor:"#173B68",borderRadius:11,padding:13,flex:1,alignItems:"center"},
  reject:{borderWidth:1,borderColor:"#E3B8B8",borderRadius:11,padding:13,minWidth:90,alignItems:"center",backgroundColor:"#FFF8F8"},
  rejectText:{color:"#A33A3A",fontWeight:"900"},
  footerLink:{alignItems:"center",padding:18,marginTop:14}
});
