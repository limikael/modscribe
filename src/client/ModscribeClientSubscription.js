export default class ModscribeClientSubscription extends EventTarget{
	constructor({host, port, deviceId, address}) {
		super();

		this.host=host;
		this.port=port;
		this.deviceId=deviceId;
		this.address=address;
		this.locallyChanged=false;
		this.writeInProgress=false;
		this.connected=false;

		Object.defineProperty(this,"value",{
			get: ()=>this.internalValue,
			set: (value)=>{
				if (value===this.internalValue)
					return;

				this.internalValue=value;
				this.locallyChanged=true;
				this.commit();
				this.dispatchEvent(new Event("change"));
			}
		});
	}

	notifyOpen() {
		if (this.connected)
			return;

		this.connected=true;
		this.dispatchEvent(new Event("change"));
		this.commit();
	}

	async commit() {
		if (this.writeInProgress ||
				!this.locallyChanged ||
				!this.client.isOpen())
			return;

		this.locallyChanged=false;
		this.writeInProgress=true;
		await this.client.rpc.registerSet(this.registerId,this.internalValue);
		await new Promise(r=>setTimeout(r,100));
		this.writeInProgress=false;

		if (this.locallyChanged)
			this.commit();
	}

	notifyExternalChange(value) {
		if (value===this.internalValue ||
				this.locallyChanged)
			return;

		this.internalValue=value;
		this.dispatchEvent(new Event("change"));
	}
}

export function getSubscriptionKey({host, port, deviceId, address}) {
	return `${host}:${port}:${deviceId}:${address}`;
}