# Source version tuple mixing HOLD — MS-25 (not MS30)
Current individual manufacturer's MS-25 M2-6619A 2025.09.04 https://aicohsha.co.jp/wp-content/uploads/2020/03/MS-25.pdf gives W545×D790×H1445, bowl full26L, approximate287kg. Older same manufacturer's 2021 catalog p.7 https://aicohsha.co.jp/wp-content/uploads/2021/05/MS-1.pdf#page=7 gives W550×D790×H1400, bowl full26L, approx280kg. Official current product spec agrees current drawing. Same exact model code does not establish separate SKU without further evidence. MS25 official group image is MS20/25 shared, no model generation. 
A deliberately synthetic (not actual canonical sample) W548×D800×H1420 planning rectangle exposes why versions must be inseparable:
- Current tuple residual [548−545,800−790,1420−1445]=[+3,+10,−25]mm, HOLD.
- Old tuple residual [548−550,800−790,1420−1400]=[−2,+10,+20]mm, HOLD.
- Invalid cross-version tuple [545,790,1400] would yield [+3,+10,+20] and false pass; disallow.
Keep source revision URL/date/tuple atomic. No synthetic gap is added to app or 164 actual gap denominator; no real installation/safety fit conclusions. MS30 source C2-6490A 2025.09.04 separate exact same nominal envelope but 31L and stronger individual photo. Never copy old MS25 height or alternate capacity to MS30. No new modeling or UI.
