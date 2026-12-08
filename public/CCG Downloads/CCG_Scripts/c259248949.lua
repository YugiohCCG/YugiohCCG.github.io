-- Drytron Abell
local s=c259248949
local ID=259248949
local DRYTRON=0x154
local PROMPTS=133248949

function s.initial_effect(c)
	local ritual=Effect.CreateEffect(c)
	ritual:SetDescription(aux.Stringid(PROMPTS,0))
	ritual:SetCategory(CATEGORY_SPECIAL_SUMMON+CATEGORY_TODECK)
	ritual:SetType(EFFECT_TYPE_ACTIVATE)
	ritual:SetCode(EVENT_FREE_CHAIN)
	ritual:SetCountLimit(1,ID+EFFECT_COUNT_CODE_OATH)
	ritual:SetTarget(s.ritual_target)
	ritual:SetOperation(s.ritual_operation)
	c:RegisterEffect(ritual)
end

function s.recipient_locations(tp)
	if Duel.GetFieldGroupCount(tp,0,LOCATION_MZONE)>0 then
		return LOCATION_HAND+LOCATION_GRAVE
	end
	return LOCATION_HAND
end

function s.material_filter(c)
	return c:IsType(TYPE_MONSTER) and c:IsSetCard(DRYTRON) and c:IsAbleToDeck()
		and (not c:IsLocation(LOCATION_REMOVED) or c:IsFaceup())
end

function s.materials(tp,recipient)
	local pool=Duel.GetMatchingGroup(aux.NecroValleyFilter(s.material_filter),tp,LOCATION_GRAVE+LOCATION_REMOVED,0,recipient)
	-- The Spell itself authorizes shuffling this explicit off-field material pool.
	if recipient.mat_filter then pool=pool:Filter(recipient.mat_filter,nil,tp) end
	return pool
end

function s.ritual_attack(c)
	return math.max(0,c:GetAttack())
end

function s.material_group_filter(group,tp,recipient)
	local required=s.ritual_attack(recipient)
	local total=group:GetSum(s.ritual_attack)
	if total<required then return false end
	-- At least one material is required and no selected card may be redundant.
	if group:GetCount()>1 and group:IsExists(function(c) return total-s.ritual_attack(c)>=required end,1,nil) then
		return false
	end
	return not recipient.mat_group_check or recipient.mat_group_check(group,tp)
end

function s.recipient_filter(c,e,tp)
	if not (c:IsType(TYPE_MONSTER) and c:IsType(TYPE_RITUAL) and c:IsSetCard(DRYTRON)
		and c:IsCanBeSpecialSummoned(e,SUMMON_TYPE_RITUAL,tp,false,true)) then return false end
	local pool=s.materials(tp,c)
	return pool:GetCount()>0 and pool:CheckSubGroup(s.material_group_filter,1,pool:GetCount(),tp,c)
end

function s.ritual_target(e,tp,eg,ep,ev,re,r,rp,chk)
	local locations=s.recipient_locations(tp)
	if chk==0 then return Duel.GetLocationCount(tp,LOCATION_MZONE)>0
		and Duel.IsExistingMatchingCard(aux.NecroValleyFilter(s.recipient_filter),tp,locations,0,1,nil,e,tp) end
	Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,nil,1,tp,locations)
	Duel.SetOperationInfo(0,CATEGORY_TODECK,nil,1,tp,LOCATION_GRAVE+LOCATION_REMOVED)
end

function s.ritual_operation(e,tp)
	if Duel.GetLocationCount(tp,LOCATION_MZONE)<=0 then return end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SPSUMMON)
	local recipient=Duel.SelectMatchingCard(tp,aux.NecroValleyFilter(s.recipient_filter),tp,s.recipient_locations(tp),0,1,1,nil,e,tp):GetFirst()
	if not recipient then return end
	local pool=s.materials(tp,recipient)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TODECK)
	local materials=pool:SelectSubGroup(tp,s.material_group_filter,false,1,pool:GetCount(),tp,recipient)
	if not materials then return end
	recipient:SetMaterial(materials)
	local count=materials:GetCount()
	if Duel.SendtoDeck(materials,nil,SEQ_DECKSHUFFLE,REASON_EFFECT+REASON_MATERIAL+REASON_RITUAL)~=count
		or materials:IsExists(function(c) return not c:IsLocation(LOCATION_DECK+LOCATION_EXTRA) end,1,nil) then return end
	Duel.BreakEffect()
	if Duel.SpecialSummon(recipient,SUMMON_TYPE_RITUAL,tp,tp,false,true,POS_FACEUP)>0 then
		recipient:CompleteProcedure()
	end
end

