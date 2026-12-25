-- Drytron Shooting Star
local s=c259370758
local ID=259370758
local DRYTRON=0x154
local PROMPTS=133370758

function s.initial_effect(c)
	local boost=Effect.CreateEffect(c)
	boost:SetDescription(aux.Stringid(PROMPTS,0))
	boost:SetType(EFFECT_TYPE_ACTIVATE)
	boost:SetCode(EVENT_FREE_CHAIN)
	boost:SetProperty(EFFECT_FLAG_CARD_TARGET)
	boost:SetCategory(CATEGORY_ATKCHANGE+CATEGORY_DISABLE)
	boost:SetCountLimit(1,ID+EFFECT_COUNT_CODE_OATH)
	boost:SetCost(s.ritual_oath)
	boost:SetTarget(s.boost_target)
	boost:SetOperation(s.boost_operation)
	c:RegisterEffect(boost)

	local settrap=Effect.CreateEffect(c)
	settrap:SetDescription(aux.Stringid(PROMPTS,1))
	settrap:SetType(EFFECT_TYPE_IGNITION)
	settrap:SetRange(LOCATION_GRAVE)
	settrap:SetCountLimit(1,ID+100)
	settrap:SetCost(s.trap_cost)
	settrap:SetTarget(s.trap_target)
	settrap:SetOperation(s.trap_operation)
	c:RegisterEffect(settrap)
	Duel.AddCustomActivityCounter(ID,ACTIVITY_SPSUMMON,s.ritual_counter_filter)
end

function s.ritual_counter_filter(c)
	return c:IsRace(RACE_MACHINE) or not c:IsSummonType(SUMMON_TYPE_RITUAL)
end

function s.ritual_limit(e,c,sump,sumtype)
	return not c:IsRace(RACE_MACHINE) and sumtype&SUMMON_TYPE_RITUAL==SUMMON_TYPE_RITUAL
end

function s.ritual_oath(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.GetCustomActivityCount(ID,tp,ACTIVITY_SPSUMMON)==0 end
	local limit=Effect.CreateEffect(e:GetHandler())
	limit:SetType(EFFECT_TYPE_FIELD)
	limit:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON)
	limit:SetProperty(EFFECT_FLAG_PLAYER_TARGET+EFFECT_FLAG_OATH)
	limit:SetTargetRange(1,0)
	limit:SetTarget(s.ritual_limit)
	limit:SetReset(RESET_PHASE+PHASE_END)
	Duel.RegisterEffect(limit,tp)
end

function s.deck_cost_filter(c)
	return c:IsType(TYPE_MONSTER) and c:IsSetCard(DRYTRON) and c:IsAbleToGraveAsCost()
end

function s.boost_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
	if chkc then return chkc:IsLocation(LOCATION_MZONE) and chkc:IsFaceup() end
	if chk==0 then return Duel.IsExistingTarget(Card.IsFaceup,tp,LOCATION_MZONE,LOCATION_MZONE,1,nil)
		and Duel.IsExistingMatchingCard(s.deck_cost_filter,tp,LOCATION_DECK,0,1,nil) end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_FACEUP)
	Duel.SelectTarget(tp,Card.IsFaceup,tp,LOCATION_MZONE,LOCATION_MZONE,1,1,nil)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
	local sent=Duel.SelectMatchingCard(tp,s.deck_cost_filter,tp,LOCATION_DECK,0,1,1,nil):GetFirst()
	e:SetLabel(-1)
	if sent and Duel.SendtoGrave(sent,REASON_COST)>0 and sent:IsLocation(LOCATION_GRAVE) then
		e:SetLabel(math.max(0,sent:GetAttack()))
	end
end

function s.boost_operation(e)
	local target=Duel.GetFirstTarget()
	local atk=e:GetLabel()
	if atk<0 or not target or not target:IsRelateToEffect(e) or not target:IsFaceup() or target:IsImmuneToEffect(e) then return end
	local c=e:GetHandler()
	local boost=Effect.CreateEffect(c)
	boost:SetType(EFFECT_TYPE_SINGLE)
	boost:SetCode(EFFECT_UPDATE_ATTACK)
	boost:SetValue(atk)
	boost:SetReset(RESET_EVENT+RESETS_STANDARD)
	target:RegisterEffect(boost)

	local attack=Effect.CreateEffect(c)
	attack:SetType(EFFECT_TYPE_SINGLE)
	attack:SetCode(EFFECT_CANNOT_ATTACK)
	attack:SetReset(RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END)
	target:RegisterEffect(attack)
	if target:IsType(TYPE_EFFECT) then
		local disable=Effect.CreateEffect(c)
		disable:SetType(EFFECT_TYPE_SINGLE)
		disable:SetCode(EFFECT_DISABLE)
		disable:SetReset(RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END)
		target:RegisterEffect(disable)
		local disable_effect=disable:Clone()
		disable_effect:SetCode(EFFECT_DISABLE_EFFECT)
		target:RegisterEffect(disable_effect)
	end
end

function s.trap_cost(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return aux.bfgcost(e,tp,eg,ep,ev,re,r,rp,0) and s.ritual_oath(e,tp,eg,ep,ev,re,r,rp,0) end
	aux.bfgcost(e,tp,eg,ep,ev,re,r,rp,1)
	s.ritual_oath(e,tp,eg,ep,ev,re,r,rp,1)
end

function s.trap_filter(c)
	return c:IsType(TYPE_TRAP) and c:IsSetCard(DRYTRON) and c:IsSSetable()
end

function s.trap_target(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.GetLocationCount(tp,LOCATION_SZONE)>0
		and Duel.IsExistingMatchingCard(s.trap_filter,tp,LOCATION_DECK,0,1,nil) end
end

function s.trap_operation(e,tp)
	if Duel.GetLocationCount(tp,LOCATION_SZONE)<=0 then return end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
	local selected=Duel.SelectMatchingCard(tp,s.trap_filter,tp,LOCATION_DECK,0,1,1,nil):GetFirst()
	if selected then Duel.SSet(tp,selected) end
end
