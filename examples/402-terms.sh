#!/bin/sh
# A Taifoon wall's 402 with no payment: the PAYMENT-REQUIRED header decoded, its Incentiv entries only. Needs curl, base64 and jq.
curl -s -D - -o /dev/null -X POST https://coord.taifoon.dev/v1/x402/class/inference.metered -H 'content-type: application/json' -d '{}' \
  | sed -n 's/^payment-required: *//Ip' | tr -d '\r' | base64 -d | jq '.accepts | map(select(.scheme | startswith("incentiv-")))'
