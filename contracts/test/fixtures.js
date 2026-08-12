const { ethers } = require("hardhat");

async function deployCoreFixture() {
  const [deployer, feeToSetter, alice, bob] = await ethers.getSigners();

  const Factory = await ethers.getContractFactory("UniFlowFactory");
  const factory = await Factory.deploy(feeToSetter.address);

  const WETH = await ethers.getContractFactory("WETH9");
  const weth = await WETH.deploy();

  const Router = await ethers.getContractFactory("UniFlowRouter");
  const router = await Router.deploy(await factory.getAddress(), await weth.getAddress());

  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const tokenA = await MockERC20.deploy("UniFlow Test Token A", "TTA", 18);
  const tokenB = await MockERC20.deploy("UniFlow Test Token B", "TTB", 18);

  const mintAmount = ethers.parseEther("1000000");
  for (const token of [tokenA, tokenB]) {
    await token.mint(deployer.address, mintAmount);
    await token.mint(alice.address, mintAmount);
    await token.mint(bob.address, mintAmount);
  }

  return { deployer, feeToSetter, alice, bob, factory, weth, router, tokenA, tokenB };
}

module.exports = { deployCoreFixture };
