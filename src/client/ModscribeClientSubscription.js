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
			let readValue=await this.write(this.internalValue);
			await new Promise(r=>setTimeout(r,100));
			this.writeInProgress=false;

			if (this.locallyChanged)
				this.commit();

			else {
				if (readValue!==this.internalValue) {
					this.internalValue=readValue
					this.dispatchEvent(new Event("change"));
				}
			}
		}

		notifyExternalChange(value) {
			if (value===this.internalValue ||
					this.locallyChanged)
				return;

			this.internalValue=value;
			this.dispatchEvent(new Event("change"));
		}

		async write(value) {
			if (!this.client.isOpen())
				throw new Error("client disconnected");

			if (!this.watchId)
				throw new Error("not initialized");

			return await this.client.rpc.modbusWrite({
				watchId: this.watchId,
				value: value,
				readback: true
			});

			/*return await this.client.rpc.modbusWrite({
				host: this.host,
				port: this.port,
				deviceId: this.deviceId,
				address: this.address,
				value: value,
				readback: true
			});*/
		}
	}

	export function getSubscriptionKey({host, port, deviceId, address}) {
		return `${host}:${port}:${deviceId}:${address}`;
	}