const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

// Deploys the full protocol to whichever network Hardhat is pointed at
// (defaults to the local node) and seeds a FLOW/USDC-style demo pool so the
// frontend and backend indexer have something to display out of the box.
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying UniFlow to "${network.name}" as ${deployer.address}`);

  const Factory = await ethers.getContractFactory("UniFlowFactory");
  const factory = await Factory.deploy(deployer.address);
  await factory.waitForDeployment();
  console.log(`UniFlowFactory:  ${await factory.getAddress()}`);

  const WETH = await ethers.getContractFactory("WETH9");
  const weth = await WETH.deploy();
  await weth.waitForDeployment();
  console.log(`WETH9:           ${await weth.getAddress()}`);

  const Router = await ethers.getContractFactory("UniFlowRouter");
  const router = await Router.deploy(await factory.getAddress(), await weth.getAddress());
  await router.waitForDeployment();
  console.log(`UniFlowRouter:   ${await router.getAddress()}`);

  const Token = await ethers.getContractFactory("UniFlowToken");
  const flow = await Token.deploy(deployer.address);
  await flow.waitForDeployment();
  console.log(`UniFlowToken:    ${await flow.getAddress()}`);

  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const usdc = await MockERC20.deploy("Demo USD Coin", "USDC", 6);
  await usdc.waitForDeployment();
  const dai = await MockERC20.deploy("Demo DAI Stablecoin", "DAI", 18);
  await dai.waitForDeployment();
  console.log(`Demo USDC:       ${await usdc.getAddress()}`);
  console.log(`Demo DAI:        ${await dai.getAddress()}`);

  // Seed the deployer with demo balances and bootstrap two liquidity pools
  // (FLOW/USDC and USDC/DAI) so the app isn't empty on first load.
  await (await usdc.mint(deployer.address, 5_000_000n * 10n ** 6n)).wait();
  await (await dai.mint(deployer.address, ethers.parseEther("5000000"))).wait();
  await (await flow.mint(deployer.address, ethers.parseEther("2000000"))).wait();

  const deadline = Math.floor(Date.now() / 1000) + 3600;

  await (await flow.approve(await router.getAddress(), ethers.MaxUint256)).wait();
  await (await usdc.approve(await router.getAddress(), ethers.MaxUint256)).wait();
  await (await dai.approve(await router.getAddress(), ethers.MaxUint256)).wait();

  await (
    await router.addLiquidity(
      await flow.getAddress(),
      await usdc.getAddress(),
      ethers.parseEther("500000"), // 500k FLOW
      500_000n * 10n ** 6n, // 500k USDC -> seeds FLOW at $1.00
      0,
      0,
      deployer.address,
      deadline
    )
  ).wait();

  await (
    await router.addLiquidity(
      await usdc.getAddress(),
      await dai.getAddress(),
      1_000_000n * 10n ** 6n,
      ethers.parseEther("1000000"),
      0,
      0,
      deployer.address,
      deadline
    )
  ).wait();
  console.log("Seeded FLOW/USDC and USDC/DAI pools with initial liquidity");

  // Deploy a StakingRewards farm for the FLOW/USDC LP token, funded with a
  // 30-day FLOW emission so the Farm page has live numbers to show.
  const flowUsdcPair = await factory.getPair(await flow.getAddress(), await usdc.getAddress());
  const Staking = await ethers.getContractFactory("StakingRewards");
  const staking = await Staking.deploy(flowUsdcPair, await flow.getAddress(), deployer.address);
  await staking.waitForDeployment();

  const emission = ethers.parseEther("300000"); // 300k FLOW over 30 days
  await (await staking.setRewardsDuration(30 * 24 * 3600)).wait();
  await (await flow.transfer(await staking.getAddress(), emission)).wait();
  await (await staking.notifyRewardAmount(emission)).wait();
  console.log(`StakingRewards:  ${await staking.getAddress()} (FLOW/USDC farm)`);

  const deployment = {
    network: network.name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    deployedAt: new Date().toISOString(),
    contracts: {
      UniFlowFactory: await factory.getAddress(),
      UniFlowRouter: await router.getAddress(),
      WETH9: await weth.getAddress(),
      UniFlowToken: await flow.getAddress(),
      DemoUSDC: await usdc.getAddress(),
      DemoDAI: await dai.getAddress(),
      FlowUsdcStakingRewards: await staking.getAddress(),
      FlowUsdcPair: flowUsdcPair,
    },
  };

  const outDir = path.join(__dirname, "..", "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${network.name}.json`);
  fs.writeFileSync(outFile, JSON.stringify(deployment, null, 2));
  console.log(`\nWrote deployment addresses to ${outFile}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
