import { ethers, network } from "hardhat";

async function main() {
  console.log(`\n🗳️  Deploying Ballot to: ${network.name}`);
  console.log("─".repeat(45));

  const proposalNames = ["Library", "Park", "Sports Complex"];

  const [deployer] = await ethers.getSigners();
  console.log(`📋 Deployer (Chairperson): ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`💰 Balance: ${ethers.formatEther(balance)} ETH`);

  if (network.name === "sepolia" && balance < ethers.parseEther("0.01")) {
    throw new Error("Insufficient ETH. Get Sepolia ETH from https://sepoliafaucet.com");
  }

  console.log(`\n📜 Proposals: ${proposalNames.join(", ")}`);
  console.log("⏳ Deploying...\n");

  const Ballot = await ethers.getContractFactory("Ballot");
  const ballot = await Ballot.deploy(proposalNames);
  await ballot.waitForDeployment();

  const address = await ballot.getAddress();
  const deployTx = ballot.deploymentTransaction();

  console.log(`✅ Contract deployed at: ${address}`);
  console.log(`🔗 Tx hash: ${deployTx?.hash}`);

  if (network.name === "sepolia") {
    console.log(`\n🔍 View on Etherscan:`);
    console.log(`   https://sepolia.etherscan.io/address/${address}`);
    console.log(`\n⏳ Waiting 30s before verifying on Etherscan...`);
    await new Promise((r) => setTimeout(r, 30000));

    try {
      const { run } = await import("hardhat");
      await run("verify:verify", {
        address,
        constructorArguments: [proposalNames],
      });
      console.log("✅ Contract verified on Etherscan!");
    } catch (e: any) {
      if (e.message?.includes("Already Verified")) {
        console.log("ℹ️  Already verified.");
      } else {
        console.warn("⚠️  Verification failed:", e.message);
      }
    }
  }

  console.log("\n─".repeat(45));
  console.log("🎉 Deployment complete!");
  console.log("\nNext steps:");
  console.log("  1. Call openVoting() as chairperson to start the election");
  console.log("  2. Call giveRightToVote(address) to authorize voters");
  console.log("  3. Voters call vote(proposalIndex) to cast votes");
  console.log("  4. Call closeVoting() to end the election");
  console.log("  5. Call winnerName() to see the result");
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
