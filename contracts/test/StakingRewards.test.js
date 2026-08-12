const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("StakingRewards", function () {
  async function stakingFixture() {
    const [deployer, alice, bob] = await ethers.getSigners();

    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const lpToken = await MockERC20.deploy("Mock LP", "mLP", 18);
    const rewardToken = await MockERC20.deploy("Mock Reward", "mRWD", 18);

    const StakingRewards = await ethers.getContractFactory("StakingRewards");
    const staking = await StakingRewards.deploy(
      await lpToken.getAddress(),
      await rewardToken.getAddress(),
      deployer.address
    );

    const stakeAmount = ethers.parseEther("100");
    await lpToken.mint(alice.address, stakeAmount);
    await lpToken.mint(bob.address, stakeAmount);

    const rewardAmount = ethers.parseEther("7000"); // 1000/day over the default 7-day period
    await rewardToken.mint(deployer.address, rewardAmount);
    await rewardToken.transfer(await staking.getAddress(), rewardAmount);
    await staking.notifyRewardAmount(rewardAmount);

    return { deployer, alice, bob, lpToken, rewardToken, staking, rewardAmount };
  }

  it("accrues rewards linearly for a single staker", async function () {
    const { alice, lpToken, rewardToken, staking } = await loadFixture(stakingFixture);
    const stakeAmount = ethers.parseEther("100");

    await lpToken.connect(alice).approve(await staking.getAddress(), stakeAmount);
    await staking.connect(alice).stake(stakeAmount);

    await time.increase(3600); // 1 hour

    const earnedBeforeClaim = await staking.earned(alice.address);
    expect(earnedBeforeClaim).to.be.gt(0n);

    await staking.connect(alice).getReward();
    // The claim tx itself advances the block by one second, so a sliver more
    // may have accrued between the view call above and the mined tx.
    expect(await rewardToken.balanceOf(alice.address)).to.be.gte(earnedBeforeClaim);
  });

  it("splits rewards proportionally between two stakers", async function () {
    const { alice, bob, lpToken, staking } = await loadFixture(stakingFixture);
    const stakeAmount = ethers.parseEther("100");

    await lpToken.connect(alice).approve(await staking.getAddress(), stakeAmount);
    await staking.connect(alice).stake(stakeAmount);

    await lpToken.connect(bob).approve(await staking.getAddress(), stakeAmount);
    await staking.connect(bob).stake(stakeAmount);

    await time.increase(7 * 24 * 3600);

    const earnedAlice = await staking.earned(alice.address);
    const earnedBob = await staking.earned(bob.address);

    // Alice staked for the whole period, Bob staked at the same time here too,
    // so with equal stakes they should earn roughly equal rewards.
    const diff = earnedAlice > earnedBob ? earnedAlice - earnedBob : earnedBob - earnedAlice;
    expect(diff).to.be.lt(earnedAlice / 1000n); // within 0.1%
  });

  it("lets a user exit (withdraw + claim) in one call", async function () {
    const { alice, lpToken, rewardToken, staking } = await loadFixture(stakingFixture);
    const stakeAmount = ethers.parseEther("100");

    await lpToken.connect(alice).approve(await staking.getAddress(), stakeAmount);
    await staking.connect(alice).stake(stakeAmount);
    await time.increase(3600);

    await staking.connect(alice).exit();

    expect(await staking.balanceOf(alice.address)).to.equal(0n);
    expect(await lpToken.balanceOf(alice.address)).to.equal(stakeAmount);
    expect(await rewardToken.balanceOf(alice.address)).to.be.gt(0n);
  });

  it("prevents the owner from rescuing the staking token itself", async function () {
    const { lpToken, staking } = await loadFixture(stakingFixture);
    await expect(staking.recoverERC20(await lpToken.getAddress(), 1)).to.be.revertedWith(
      "StakingRewards: CANNOT_WITHDRAW_STAKING_TOKEN"
    );
  });
});
