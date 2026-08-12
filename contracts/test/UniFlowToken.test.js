const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("UniFlowToken (FLOW)", function () {
  async function tokenFixture() {
    const [deployer, alice] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("UniFlowToken");
    const token = await Token.deploy(deployer.address);
    return { deployer, alice, token };
  }

  it("mints the genesis supply to the recipient", async function () {
    const { deployer, token } = await loadFixture(tokenFixture);
    expect(await token.balanceOf(deployer.address)).to.equal(await token.GENESIS_SUPPLY());
    expect(await token.totalSupply()).to.equal(await token.GENESIS_SUPPLY());
  });

  it("lets the owner mint further emissions up to the hard cap", async function () {
    const { deployer, alice, token } = await loadFixture(tokenFixture);
    const amount = ethers.parseEther("1000");

    await token.mint(alice.address, amount);
    expect(await token.balanceOf(alice.address)).to.equal(amount);

    const cap = await token.MAX_SUPPLY();
    const remaining = cap - (await token.totalSupply());
    await expect(token.mint(alice.address, remaining + 1n)).to.be.revertedWith("FLOW: CAP_EXCEEDED");
  });

  it("blocks non-owners from minting", async function () {
    const { alice, token } = await loadFixture(tokenFixture);
    await expect(token.connect(alice).mint(alice.address, 1)).to.be.revertedWithCustomError(
      token,
      "OwnableUnauthorizedAccount"
    );
  });

  it("permanently disables minting once renounced", async function () {
    const { deployer, alice, token } = await loadFixture(tokenFixture);
    await token.renounceMinting();
    await expect(token.mint(alice.address, 1)).to.be.revertedWith("FLOW: MINTING_RENOUNCED");
  });

  it("tracks vote weight checkpoints after self-delegation", async function () {
    const { deployer, token } = await loadFixture(tokenFixture);
    await token.delegate(deployer.address);
    const votes = await token.getVotes(deployer.address);
    expect(votes).to.equal(await token.GENESIS_SUPPLY());
  });
});
