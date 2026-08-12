const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { deployCoreFixture } = require("./fixtures");

const DEADLINE = () => Math.floor(Date.now() / 1000) + 3600;

describe("UniFlowRouter", function () {
  async function addInitialLiquidity() {
    const ctx = await loadFixture(deployCoreFixture);
    const { deployer, router, tokenA, tokenB } = ctx;
    const amount = ethers.parseEther("10000");

    await tokenA.approve(await router.getAddress(), amount);
    await tokenB.approve(await router.getAddress(), amount);
    await router.addLiquidity(
      await tokenA.getAddress(),
      await tokenB.getAddress(),
      amount,
      amount,
      0,
      0,
      deployer.address,
      DEADLINE()
    );
    return ctx;
  }

  it("creates a pair on first addLiquidity and mints LP tokens", async function () {
    const { deployer, factory, tokenA, tokenB } = await addInitialLiquidity();

    const pairAddress = await factory.getPair(await tokenA.getAddress(), await tokenB.getAddress());
    expect(pairAddress).to.not.equal(ethers.ZeroAddress);

    const pair = await ethers.getContractAt("UniFlowPair", pairAddress);
    const lpBalance = await pair.balanceOf(deployer.address);
    expect(lpBalance).to.be.gt(0n);
  });

  it("swaps tokenA for tokenB along a direct path, respecting the 0.3% fee", async function () {
    const { alice, router, tokenA, tokenB } = await addInitialLiquidity();
    const amountIn = ethers.parseEther("100");

    await tokenA.connect(alice).approve(await router.getAddress(), amountIn);
    const path = [await tokenA.getAddress(), await tokenB.getAddress()];
    const amountsOut = await router.getAmountsOut(amountIn, path);

    const balBefore = await tokenB.balanceOf(alice.address);
    await router.connect(alice).swapExactTokensForTokens(amountIn, 0, path, alice.address, DEADLINE());
    const balAfter = await tokenB.balanceOf(alice.address);

    expect(balAfter - balBefore).to.equal(amountsOut[1]);
    // constant-product AMM: output must be strictly less than input at 1:1 reserves due to fee
    expect(amountsOut[1]).to.be.lt(amountIn);
  });

  it("reverts a swap when slippage protection is violated", async function () {
    const { alice, router, tokenA, tokenB } = await addInitialLiquidity();
    const amountIn = ethers.parseEther("100");
    await tokenA.connect(alice).approve(await router.getAddress(), amountIn);
    const path = [await tokenA.getAddress(), await tokenB.getAddress()];
    const unrealisticMinOut = ethers.parseEther("1000000");

    await expect(
      router.connect(alice).swapExactTokensForTokens(amountIn, unrealisticMinOut, path, alice.address, DEADLINE())
    ).to.be.revertedWith("UniFlowRouter: INSUFFICIENT_OUTPUT_AMOUNT");
  });

  it("removes liquidity and returns underlying tokens", async function () {
    const { deployer, router, factory, tokenA, tokenB } = await addInitialLiquidity();
    const pairAddress = await factory.getPair(await tokenA.getAddress(), await tokenB.getAddress());
    const pair = await ethers.getContractAt("UniFlowPair", pairAddress);
    const lpBalance = await pair.balanceOf(deployer.address);

    await pair.approve(await router.getAddress(), lpBalance);
    const balABefore = await tokenA.balanceOf(deployer.address);

    await router.removeLiquidity(
      await tokenA.getAddress(),
      await tokenB.getAddress(),
      lpBalance,
      0,
      0,
      deployer.address,
      DEADLINE()
    );

    const balAAfter = await tokenA.balanceOf(deployer.address);
    expect(balAAfter).to.be.gt(balABefore);
    expect(await pair.balanceOf(deployer.address)).to.equal(0n);
  });

  it("reverts once the deadline has passed", async function () {
    const { alice, router, tokenA, tokenB } = await addInitialLiquidity();
    const amountIn = ethers.parseEther("1");
    await tokenA.connect(alice).approve(await router.getAddress(), amountIn);
    const path = [await tokenA.getAddress(), await tokenB.getAddress()];

    await expect(
      router.connect(alice).swapExactTokensForTokens(amountIn, 0, path, alice.address, 1)
    ).to.be.revertedWith("UniFlowRouter: EXPIRED");
  });
});
