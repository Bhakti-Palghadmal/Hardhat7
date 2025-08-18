const hre = require("hardhat");

async function main() {
  const GroupChat = await hre.ethers.getContractFactory("GroupChat");
  const groupChat = await GroupChat.deploy();

  // For ethers v6
  await groupChat.waitForDeployment();

  console.log("GroupChat deployed to:", await groupChat.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
