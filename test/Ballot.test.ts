import { expect } from "chai";
import { ethers } from "hardhat";
import { Ballot } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Ballot", function () {
  let ballot: Ballot;
  let chairperson: HardhatEthersSigner;
  let voter1: HardhatEthersSigner;
  let voter2: HardhatEthersSigner;
  let voter3: HardhatEthersSigner;
  let unauthorized: HardhatEthersSigner;

  const PROPOSALS = ["Library", "Park", "Sports Complex"];

  beforeEach(async () => {
    [chairperson, voter1, voter2, voter3, unauthorized] = await ethers.getSigners();
    const Ballot = await ethers.getContractFactory("Ballot");
    ballot = await Ballot.deploy(PROPOSALS);
    await ballot.waitForDeployment();
  });

  // ─── Deployment ─────────────────────────────────────────────────────────────

  describe("Deployment", () => {
    it("Sets the chairperson correctly", async () => {
      expect(await ballot.chairperson()).to.equal(chairperson.address);
    });

    it("Chairperson starts with voting weight 1", async () => {
      const v = await ballot.voters(chairperson.address);
      expect(v.weight).to.equal(1);
    });

    it("Stores all proposals with zero votes", async () => {
      expect(await ballot.getProposalCount()).to.equal(3);
      for (let i = 0; i < PROPOSALS.length; i++) {
        const [name, count] = await ballot.getProposal(i);
        expect(name).to.equal(PROPOSALS[i]);
        expect(count).to.equal(0);
      }
    });

    it("Voting starts closed", async () => {
      expect(await ballot.votingOpen()).to.equal(false);
    });

    it("Reverts if fewer than 2 proposals given", async () => {
      const Ballot = await ethers.getContractFactory("Ballot");
      await expect(Ballot.deploy(["Only One"])).to.be.revertedWith(
        "Need at least 2 proposals"
      );
    });
  });

  // ─── Voting Period Control ───────────────────────────────────────────────────

  describe("Voting Period Control", () => {
    it("Chairperson can open voting", async () => {
      await expect(ballot.openVoting()).to.emit(ballot, "VotingStarted");
      expect(await ballot.votingOpen()).to.equal(true);
    });

    it("Non-chairperson cannot open voting", async () => {
      await expect(ballot.connect(voter1).openVoting()).to.be.revertedWith(
        "Only chairperson can do this"
      );
    });

    it("Cannot open voting twice", async () => {
      await ballot.openVoting();
      await expect(ballot.openVoting()).to.be.revertedWith("Voting already open");
    });

    it("Chairperson can close voting", async () => {
      await ballot.openVoting();
      await expect(ballot.closeVoting()).to.emit(ballot, "VotingEnded");
      expect(await ballot.votingOpen()).to.equal(false);
    });

    it("Cannot close voting if not open", async () => {
      await expect(ballot.closeVoting()).to.be.revertedWith("Voting already closed");
    });
  });

  // ─── Authorization ───────────────────────────────────────────────────────────

  describe("Voter Authorization", () => {
    it("Chairperson can authorize a voter", async () => {
      await expect(ballot.giveRightToVote(voter1.address))
        .to.emit(ballot, "VoterAuthorized")
        .withArgs(voter1.address);
      expect(await ballot.isAuthorized(voter1.address)).to.equal(true);
    });

    it("Non-chairperson cannot authorize", async () => {
      await expect(
        ballot.connect(voter1).giveRightToVote(voter2.address)
      ).to.be.revertedWith("Only chairperson can do this");
    });

    it("Cannot authorize an already-authorized voter", async () => {
      await ballot.giveRightToVote(voter1.address);
      await expect(ballot.giveRightToVote(voter1.address)).to.be.revertedWith(
        "Already authorized"
      );
    });

    it("Batch authorization works", async () => {
      await ballot.batchGiveRightToVote([voter1.address, voter2.address, voter3.address]);
      expect(await ballot.isAuthorized(voter1.address)).to.equal(true);
      expect(await ballot.isAuthorized(voter2.address)).to.equal(true);
      expect(await ballot.isAuthorized(voter3.address)).to.equal(true);
    });
  });

  // ─── Voting ──────────────────────────────────────────────────────────────────

  describe("Voting", () => {
    beforeEach(async () => {
      await ballot.openVoting();
      await ballot.giveRightToVote(voter1.address);
      await ballot.giveRightToVote(voter2.address);
      await ballot.giveRightToVote(voter3.address);
    });

    it("Authorized voter can vote", async () => {
      await expect(ballot.connect(voter1).vote(0))
        .to.emit(ballot, "VoteCast")
        .withArgs(voter1.address, 0);

      const [, count] = await ballot.getProposal(0);
      expect(count).to.equal(1);
    });

    it("Cannot vote twice", async () => {
      await ballot.connect(voter1).vote(0);
      await expect(ballot.connect(voter1).vote(1)).to.be.revertedWith("Already voted");
    });

    it("Unauthorized address cannot vote", async () => {
      await expect(ballot.connect(unauthorized).vote(0)).to.be.revertedWith(
        "Not authorized to vote"
      );
    });

    it("Invalid proposal index reverts", async () => {
      await expect(ballot.connect(voter1).vote(99)).to.be.revertedWith(
        "Invalid proposal index"
      );
    });

    it("Cannot vote when voting is closed", async () => {
      await ballot.closeVoting();
      await expect(ballot.connect(voter1).vote(0)).to.be.revertedWith(
        "Voting is not open"
      );
    });

    it("hasVoted returns correct state", async () => {
      expect(await ballot.hasVoted(voter1.address)).to.equal(false);
      await ballot.connect(voter1).vote(0);
      expect(await ballot.hasVoted(voter1.address)).to.equal(true);
    });
  });

  // ─── Delegation ──────────────────────────────────────────────────────────────

  describe("Delegation", () => {
    beforeEach(async () => {
      await ballot.openVoting();
      await ballot.giveRightToVote(voter1.address);
      await ballot.giveRightToVote(voter2.address);
    });

    it("Voter can delegate their vote", async () => {
      await expect(ballot.connect(voter1).delegate(voter2.address))
        .to.emit(ballot, "VoteDelegated")
        .withArgs(voter1.address, voter2.address);

      const v2 = await ballot.voters(voter2.address);
      expect(v2.weight).to.equal(2); // Own weight + delegated
    });

    it("Delegating to self reverts", async () => {
      await expect(ballot.connect(voter1).delegate(voter1.address)).to.be.revertedWith(
        "Cannot delegate to yourself"
      );
    });

    it("Delegated weight counts in final vote", async () => {
      await ballot.connect(voter1).delegate(voter2.address);
      await ballot.connect(voter2).vote(1);

      const [, count] = await ballot.getProposal(1);
      expect(count).to.equal(2);
    });

    it("Delegating after delegate voted adds to their proposal", async () => {
      await ballot.connect(voter2).vote(2);
      await ballot.connect(voter1).delegate(voter2.address);

      const [, count] = await ballot.getProposal(2);
      expect(count).to.equal(2);
    });
  });

  // ─── Winner ──────────────────────────────────────────────────────────────────

  describe("Winner Determination", () => {
    beforeEach(async () => {
      await ballot.openVoting();
      await ballot.giveRightToVote(voter1.address);
      await ballot.giveRightToVote(voter2.address);
      await ballot.giveRightToVote(voter3.address);
    });

    it("Correctly finds the winner", async () => {
      await ballot.connect(voter1).vote(1); // Park
      await ballot.connect(voter2).vote(1); // Park
      await ballot.connect(voter3).vote(2); // Sports Complex

      expect(await ballot.winnerName()).to.equal("Park");
      expect(await ballot.winningProposal()).to.equal(1);
    });

    it("getAllProposals returns correct data", async () => {
      await ballot.connect(voter1).vote(0);
      await ballot.connect(voter2).vote(2);

      const [names, counts] = await ballot.getAllProposals();
      expect(names[0]).to.equal("Library");
      expect(counts[0]).to.equal(1n);
      expect(names[2]).to.equal("Sports Complex");
      expect(counts[2]).to.equal(1n);
    });
  });
});
