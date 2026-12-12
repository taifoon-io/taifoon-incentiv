// The shape of coord-lang/incentiv.json, the Incentiv rows of the coord language that src/ reads. The values come only from that
// file (scripts/vendor.mjs writes it); this schema refuses a copy that lost a field or changed its form.
//   cue vet -c cue/incentiv.cue coord-lang/incentiv.json
#Address: =~"^0x[0-9a-fA-F]{40}$"

generated_from: string & !=""
mcp_path:       =~"^/mcp/(chain|settle|inference)/[a-z0-9-]{2,32}$" // the MCP partner profile `mcp` serves
network:        =~"^eip155:[1-9][0-9]*$"
chain_id:       int & >0
token: {
	symbol:   string & !=""
	address:  #Address
	decimals: int & >=0 & <=18
}
facilitator: {
	id:           string & !=""
	url:          =~"^https://"
	docs:         =~"^https://"
	x402_version: 2
	// the two schemes, the signed transfer first and the user operation second (src/index.mjs reads them in this order)
	schemes: [=~"-eoa-tx$", =~"-userop$"]
	scheme_extra: [string]: {entryPoint?: #Address}
	scheme_extra: (schemes[1]): entryPoint: #Address
}
gas: string | null

// the chain id is the network's own
_chain: network & "eip155:\(chain_id)"
