// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title Ballot - A decentralized voting system
/// @notice Chairperson deploys, authorizes voters, opens/closes voting, and a winner is determined by vote count
contract Ballot {

    // ─── State Variables ───────────────────────────────────────────────────────

    address public chairperson;
    bool public votingOpen;

    // ─── Structs ───────────────────────────────────────────────────────────────

    struct Voter {
        uint weight;      // Voting power (0 = not authorized)
        bool voted;       // Has already voted?
        uint vote;        // Index of proposal voted for
        address delegate; // Address this voter delegated to
    }

    struct Proposal {
        string name;
        uint voteCount;
    }

    // ─── Mappings & Arrays ─────────────────────────────────────────────────────

    mapping(address => Voter) public voters;
    Proposal[] public proposals;

    // ─── Events ────────────────────────────────────────────────────────────────

    event VoterAuthorized(address indexed voter);
    event VoteCast(address indexed voter, uint indexed proposalIndex);
    event VoteDelegated(address indexed from, address indexed to);
    event VotingStarted();
    event VotingEnded();

    // ─── Modifiers ─────────────────────────────────────────────────────────────

    modifier onlyChairperson() {
        require(msg.sender == chairperson, "Only chairperson can do this");
        _;
    }

    modifier whenVotingOpen() {
        require(votingOpen, "Voting is not open");
        _;
    }

    // ─── Constructor ───────────────────────────────────────────────────────────

    constructor(string[] memory proposalNames) {
        require(proposalNames.length > 1, "Need at least 2 proposals");
        chairperson = msg.sender;
        voters[chairperson].weight = 1;

        for (uint i = 0; i < proposalNames.length; i++) {
            require(bytes(proposalNames[i]).length > 0, "Proposal name cannot be empty");
            proposals.push(Proposal({ name: proposalNames[i], voteCount: 0 }));
        }

        votingOpen = false;
    }

    // ─── Chairperson Functions ─────────────────────────────────────────────────

    function openVoting() public onlyChairperson {
        require(!votingOpen, "Voting already open");
        votingOpen = true;
        emit VotingStarted();
    }

    function closeVoting() public onlyChairperson {
        require(votingOpen, "Voting already closed");
        votingOpen = false;
        emit VotingEnded();
    }

    function giveRightToVote(address voter) public onlyChairperson {
        require(voter != address(0), "Invalid address");
        require(!voters[voter].voted, "Voter already voted");
        require(voters[voter].weight == 0, "Already authorized");
        voters[voter].weight = 1;
        emit VoterAuthorized(voter);
    }

    function batchGiveRightToVote(address[] calldata voterList) public onlyChairperson {
        for (uint i = 0; i < voterList.length; i++) {
            address voter = voterList[i];
            if (voter != address(0) && !voters[voter].voted && voters[voter].weight == 0) {
                voters[voter].weight = 1;
                emit VoterAuthorized(voter);
            }
        }
    }

    // ─── Voter Functions ───────────────────────────────────────────────────────

    function delegate(address to) public whenVotingOpen {
        Voter storage sender = voters[msg.sender];
        require(sender.weight > 0, "Not authorized to vote");
        require(!sender.voted, "Already voted");
        require(to != msg.sender, "Cannot delegate to yourself");
        require(to != address(0), "Invalid delegate address");

        address finalDelegate = to;
        while (voters[finalDelegate].delegate != address(0)) {
            finalDelegate = voters[finalDelegate].delegate;
            require(finalDelegate != msg.sender, "Delegation loop detected");
        }

        sender.voted = true;
        sender.delegate = finalDelegate;

        Voter storage delegatee = voters[finalDelegate];
        if (delegatee.voted) {
            proposals[delegatee.vote].voteCount += sender.weight;
        } else {
            delegatee.weight += sender.weight;
        }

        emit VoteDelegated(msg.sender, finalDelegate);
    }

    function vote(uint proposal) public whenVotingOpen {
        Voter storage sender = voters[msg.sender];
        require(sender.weight > 0, "Not authorized to vote");
        require(!sender.voted, "Already voted");
        require(proposal < proposals.length, "Invalid proposal index");

        sender.voted = true;
        sender.vote = proposal;
        proposals[proposal].voteCount += sender.weight;

        emit VoteCast(msg.sender, proposal);
    }

    // ─── View Functions ────────────────────────────────────────────────────────

    function winningProposal() public view returns (uint winningProposal_) {
        uint winningVoteCount = 0;
        for (uint p = 0; p < proposals.length; p++) {
            if (proposals[p].voteCount > winningVoteCount) {
                winningVoteCount = proposals[p].voteCount;
                winningProposal_ = p;
            }
        }
    }

    function winnerName() public view returns (string memory) {
        return proposals[winningProposal()].name;
    }

    function getProposalCount() public view returns (uint) {
        return proposals.length;
    }

    function getProposal(uint index) public view returns (string memory name, uint voteCount) {
        require(index < proposals.length, "Invalid index");
        return (proposals[index].name, proposals[index].voteCount);
    }

    function getAllProposals() public view returns (string[] memory names, uint[] memory voteCounts) {
        names = new string[](proposals.length);
        voteCounts = new uint[](proposals.length);
        for (uint i = 0; i < proposals.length; i++) {
            names[i] = proposals[i].name;
            voteCounts[i] = proposals[i].voteCount;
        }
    }

    function isAuthorized(address voter) public view returns (bool) {
        return voters[voter].weight > 0;
    }

    function hasVoted(address voter) public view returns (bool) {
        return voters[voter].voted;
    }
}
