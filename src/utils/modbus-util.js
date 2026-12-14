export async function modbusRead(modbusClient, address) {
	address=Number(address);
	let res=await modbusClient.readHoldingRegisters(address-400001,1);
	return res.data[0];
}