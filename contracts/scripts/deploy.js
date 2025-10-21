const hre = require("hardhat");

async function main() {
  console.log("Deploying TrustCheck contracts...");

  // Deploy TrustToken first
  const TrustToken = await hre.ethers.getContractFactory("TrustToken");
  const trustToken = await TrustToken.deploy();
  await trustToken.waitForDeployment();

  console.log("TrustToken deployed to:", await trustToken.getAddress());

  // Deploy TrustCheck with TrustToken address
  const TrustCheck = await hre.ethers.getContractFactory("TrustCheck");
  const trustCheck = await TrustCheck.deploy(await trustToken.getAddress());
  await trustCheck.waitForDeployment();

  console.log("TrustCheck deployed to:", await trustCheck.getAddress());

  // Mint some tokens for testing
  const [deployer] = await hre.ethers.getSigners();
  const mintAmount = hre.ethers.parseEther("10000"); // 10,000 tokens for testing
  
  console.log("Minting tokens for testing...");
  await trustToken.mint(deployer.address, mintAmount);
  
  console.log("Deployment completed!");
  console.log("Deployer address:", deployer.address);
  console.log("TrustToken address:", await trustToken.getAddress());
  console.log("TrustCheck address:", await trustCheck.getAddress());
  
  // Save addresses for frontend use
  const fs = require('fs');
  const addresses = {
    TrustToken: await trustToken.getAddress(),
    TrustCheck: await trustCheck.getAddress(),
    network: hre.network.name,
    chainId: hre.network.config.chainId
  };
  
  fs.writeFileSync(
    '../frontend/src/contracts/addresses.json',
    JSON.stringify(addresses, null, 2)
  );
  
  console.log("Contract addresses saved to frontend/src/contracts/addresses.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });