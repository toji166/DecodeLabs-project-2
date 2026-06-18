/**
 * vote-interactive.ts — Manual voting CLI for Sepolia
 * Usage: npx hardhat run scripts/vote-interactive.ts --network sepolia
 */
import { ethers } from "hardhat";
import * as readline from "readline";
 
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "PASTE_YOUR_DEPLOYED_ADDRESS_HERE";
 
// Helper: ask a question and wait for input
function ask(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, resolve));
}
 
// Helper: wait for user to press Enter
function pressEnter(rl: readline.Interface): Promise<string> {
  return ask(rl, "\nPress Enter to continue...");
}
 
async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
 
  try {
    const [chairperson] = await ethers.getSigners();
    const ballot = await ethers.getContractAt("Ballot", CONTRACT_ADDRESS);
 
    console.clear();
    console.log("╔══════════════════════════════════════════╗");
    console.log("║        🗳️  BLOCKCHAIN VOTING SYSTEM       ║");
    console.log("╚══════════════════════════════════════════╝");
    console.log(`\n📋 Contract : ${CONTRACT_ADDRESS}`);
    console.log(`👤 Chairperson: ${chairperson.address}`);
 
    // ── Show current state ─────────────────────────────────────────────────
    const isOpen = await ballot.votingOpen();
    const [names, counts] = await ballot.getAllProposals();
 
    console.log(`\n📊 Voting Status: ${isOpen ? "🟢 OPEN" : "🔴 CLOSED"}`);
    console.log("\n📋 Current Proposals & Votes:");
    names.forEach((n: string, i: number) =>
      console.log(`  [${i}] ${n.padEnd(20)} — ${counts[i]} vote(s)`)
    );
 
    // ── Main menu loop ─────────────────────────────────────────────────────
    let running = true;
    while (running) {
      console.log("\n──────────────────────────────────────────");
      console.log("What would you like to do?");
      console.log("  1 — Open Voting        (Chairperson only)");
      console.log("  2 — Authorize a Voter  (Chairperson only)");
      console.log("  3 — Cast a Vote");
      console.log("  4 — Delegate Vote      (Give vote to someone)");
      console.log("  5 — View Results");
      console.log("  6 — Close Voting       (Chairperson only)");
      console.log("  7 — Exit");
      console.log("──────────────────────────────────────────");
 
      const choice = await ask(rl, "\nEnter choice (1-7): ");
 
      switch (choice.trim()) {
 
        // ── 1. Open Voting ────────────────────────────────────────────────
        case "1": {
          const open = await ballot.votingOpen();
          if (open) {
            console.log("\n⚠️  Voting is already open!");
            break;
          }
          console.log("\n⏳ Opening voting on blockchain...");
          const tx = await ballot.openVoting();
          console.log(`   Tx sent: ${tx.hash}`);
          await tx.wait();
          console.log("   ✅ Voting is now OPEN!");
          break;
        }
 
        // ── 2. Authorize Voter ────────────────────────────────────────────
        case "2": {
          console.log("\n👤 Authorize a Voter");
          const addr = await ask(rl, "Enter wallet address to authorize: ");
          if (!ethers.isAddress(addr.trim())) {
            console.log("❌ Invalid Ethereum address!");
            break;
          }
          const already = await ballot.isAuthorized(addr.trim());
          if (already) {
            console.log("⚠️  This address is already authorized!");
            break;
          }
          console.log("⏳ Authorizing on blockchain...");
          const tx = await ballot.giveRightToVote(addr.trim());
          console.log(`   Tx sent: ${tx.hash}`);
          await tx.wait();
          console.log(`   ✅ ${addr.trim()} is now authorized to vote!`);
          break;
        }
 
        // ── 3. Cast Vote ──────────────────────────────────────────────────
        case "3": {
          const open = await ballot.votingOpen();
          if (!open) {
            console.log("\n❌ Voting is not open right now!");
            break;
          }
 
          const voterAddr = await ask(rl, "\nEnter voter address (or press Enter to use chairperson): ");
          const targetAddr = voterAddr.trim() || chairperson.address;
 
          const authorized = await ballot.isAuthorized(targetAddr);
          const voted = await ballot.hasVoted(targetAddr);
 
          if (!authorized) {
            console.log(`\n❌ ${targetAddr} is NOT authorized to vote!`);
            console.log("   Use option 2 first to authorize this address.");
            break;
          }
          if (voted) {
            console.log(`\n⚠️  ${targetAddr} has already voted!`);
            break;
          }
 
          // Show proposals
          const [pNames] = await ballot.getAllProposals();
          console.log("\n📋 Proposals:");
          pNames.forEach((n: string, i: number) =>
            console.log(`  [${i}] ${n}`)
          );
 
          const proposalInput = await ask(rl, "\nEnter proposal number to vote for: ");
          const proposalIndex = parseInt(proposalInput.trim());
 
          if (isNaN(proposalIndex) || proposalIndex < 0 || proposalIndex >= pNames.length) {
            console.log("❌ Invalid proposal number!");
            break;
          }
 
          console.log(`\n⏳ Casting vote for "${pNames[proposalIndex]}"...`);
 
          // If voting as chairperson (the only signer we have)
          const tx = await ballot.vote(proposalIndex);
          console.log(`   Tx sent: ${tx.hash}`);
          await tx.wait();
          console.log(`   ✅ Vote cast for "${pNames[proposalIndex]}"!`);
          console.log(`   🔗 https://sepolia.etherscan.io/tx/${tx.hash}`);
          break;
        }
 
        // ── 4. Delegate Vote ──────────────────────────────────────────────
        case "4": {
          const open = await ballot.votingOpen();
          if (!open) {
            console.log("\n❌ Voting is not open right now!");
            break;
          }
          const toAddr = await ask(rl, "\nDelegate chairperson's vote TO address: ");
          if (!ethers.isAddress(toAddr.trim())) {
            console.log("❌ Invalid Ethereum address!");
            break;
          }
          console.log(`\n⏳ Delegating vote to ${toAddr.trim()}...`);
          const tx = await ballot.delegate(toAddr.trim());
          console.log(`   Tx sent: ${tx.hash}`);
          await tx.wait();
          console.log(`   ✅ Vote delegated to ${toAddr.trim()}!`);
          break;
        }
 
        // ── 5. View Results ───────────────────────────────────────────────
        case "5": {
          const [rNames, rCounts] = await ballot.getAllProposals();
          const status = await ballot.votingOpen();
          const total = rCounts.reduce((a: bigint, b: bigint) => a + b, 0n);
 
          console.log("\n╔══════════════════════════════╗");
          console.log("║         📊 RESULTS            ║");
          console.log("╚══════════════════════════════╝");
          console.log(`Status: ${status ? "🟢 Voting Open" : "🔴 Voting Closed"}`);
          console.log(`Total votes cast: ${total}\n`);
 
          rNames.forEach((n: string, i: number) => {
            const votes = Number(rCounts[i]);
            const pct = total > 0n ? Math.round((votes / Number(total)) * 100) : 0;
            const bar = "█".repeat(Math.floor(pct / 5)) + "░".repeat(20 - Math.floor(pct / 5));
            console.log(`  [${i}] ${n.padEnd(15)} ${bar} ${votes} votes (${pct}%)`);
          });
 
          if (total > 0n) {
            const winner = await ballot.winnerName();
            console.log(`\n🏆 Current Leader: ${winner}`);
          }
          console.log(`\n🔗 https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`);
          break;
        }
 
        // ── 6. Close Voting ───────────────────────────────────────────────
        case "6": {
          const open = await ballot.votingOpen();
          if (!open) {
            console.log("\n⚠️  Voting is already closed!");
            break;
          }
          const confirm = await ask(rl, "\n⚠️  Close voting permanently? (yes/no): ");
          if (confirm.trim().toLowerCase() !== "yes") {
            console.log("   Cancelled.");
            break;
          }
          console.log("⏳ Closing voting on blockchain...");
          const tx = await ballot.closeVoting();
          console.log(`   Tx sent: ${tx.hash}`);
          await tx.wait();
 
          const winner = await ballot.winnerName();
          console.log("   ✅ Voting is now CLOSED!");
          console.log(`   🏆 WINNER: ${winner}`);
          break;
        }
 
        // ── 7. Exit ───────────────────────────────────────────────────────
        case "7": {
          console.log("\n👋 Exiting. Goodbye!\n");
          running = false;
          break;
        }
 
        default:
          console.log("\n❌ Invalid choice. Enter 1-7.");
      }
 
      if (running && choice.trim() !== "5") {
        await pressEnter(rl);
      }
    }
 
  } finally {
    rl.close();
  }
}
 
main().catch((e) => {
  console.error("❌ Error:", e.message);
  process.exitCode = 1;
});
 
