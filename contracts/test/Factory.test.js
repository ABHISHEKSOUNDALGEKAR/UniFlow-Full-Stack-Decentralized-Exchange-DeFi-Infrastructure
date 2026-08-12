const { expect } = require("chai");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { deployCoreFixture } = require("./fixtures");

describe("UniFlowFactory", function () {
  it("creates a pair deterministically and records it both ways", async function () {
    const { factory, tokenA, tokenB } = await loadFixture(deployCoreFixture);

    await expect(factory.createPair(await tokenA.getAddress(), await tokenB.getAddress())).to.emit(
      factory,
      "PairCreated"
    );

    const pairAB = await factory.getPair(await tokenA.getAddress(), await tokenB.getAddress());
    const pairBA = await factory.getPair(await tokenB.getAddress(), await tokenA.getAddress());
    expect(pairAB).to.equal(pairBA);
    expect(pairAB).to.not.equal(ethers.ZeroAddress);
    expect(await factory.allPairsLength()).to.equal(1n);
  });

  it("reverts when creating a duplicate pair or a pair with identical tokens", async function () {
    const { factory, tokenA, tokenB } = await loadFixture(deployCoreFixture);
    await factory.createPair(await tokenA.getAddress(), await tokenB.getAddress());

    await expect(
      factory.createPair(await tokenA.getAddress(), await tokenB.getAddress())
    ).to.be.revertedWith("UniFlow: PAIR_EXISTS");

    await expect(
      factory.createPair(await tokenA.getAddress(), await tokenA.getAddress())
    ).to.be.revertedWith("UniFlow: IDENTICAL_ADDRESSES");
  });

  it("only feeToSetter can update fee recipients", async function () {
    const { factory, feeToSetter, alice } = await loadFixture(deployCoreFixture);

    await expect(factory.connect(alice).setFeeTo(alice.address)).to.be.revertedWith("UniFlow: FORBIDDEN");
    await factory.connect(feeToSetter).setFeeTo(alice.address);
    expect(await factory.feeTo()).to.equal(alice.address);
  });
});
