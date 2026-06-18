
/**
 * interact.ts — Works on Sepolia with just ONE wallet (chairperson only)
 * On Sepolia you only have your own wallet, so the chairperson votes for everyone.
 * Usage: npx hardhat run scripts/interact.ts --network sepolia
 */
import { ethers } from "hardhat";
 
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "PASTE_YOUR_DEPLOYED_ADDRESS_HERE";
 
async function main() {
  // On Sepolia, only ONE signer exists — your wallet (the chairperson)
  const [chairperson] = await ethers.getSigners();
 
  console.log("\n🗳️  Interacting with Ballot at:", CONTRACT_ADDRESS);
  console.log("👤 Chairperson:", chairperson.address);
 
  const ballot = await ethers.getContractAt("Ballot", CONTRACT_ADDRESS);
 
  // ── 1. View proposals ──────────────────────────────────────────────────────
  const [names, counts] = await ballot.getAllProposals();
  console.log("\n📋 Current Proposals:");
  names.forEach((n: string, i: number) =>
    console.log(`  [${i}] ${n} — ${counts[i]} votes`)
  );
 
  // ── 2. Check if voting is already open ────────────────────────────────────
  const isOpen = await ballot.votingOpen();
  if (!isOpen) {
    console.log("\n▶️  Opening voting...");
    const openTx = await ballot.openVoting();
    await openTx.wait();
    console.log("   ✅ Voting is open");
  } else {
    console.log("\n✅ Voting is already open");
  }
 
  // ── 3. Check if chairperson already voted ─────────────────────────────────
  const alreadyVoted = await ballot.hasVoted(chairperson.address);
  if (!alreadyVoted) {
    console.log("\n🗳️  Chairperson voting for Park (index 1)...");
    const voteTx = await ballot.vote(1);
    await voteTx.wait();
    console.log("   ✅ Vote cast!");
  } else {
    console.log("\nℹ️  Chairperson already voted");
  }
 
  // ── 4. Close voting ────────────────────────────────────────────────────────
  const stillOpen = await ballot.votingOpen();
  if (stillOpen) {
    console.log("\n⏹️  Closing voting...");
    const closeTx = await ballot.closeVoting();
    await closeTx.wait();
    console.log("   ✅ Voting closed");
  }
 
  // ── 5. Results ─────────────────────────────────────────────────────────────
  const winner = await ballot.winnerName();
  console.log(`\n🏆 Winner: ${winner}`);
 
  const [finalNames, finalCounts] = await ballot.getAllProposals();
  console.log("\n📊 Final Results:");
  finalNames.forEach((n: string, i: number) =>
    console.log(`  ${n}: ${finalCounts[i]} votes`)
  );
 
  console.log("\n✅ Done! View your contract on Etherscan:");
  console.log(`   https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`);
}
 
main().catch((e) => {
  console.error("❌ Error:", e.message);
  process.exitCode = 1;
});
