-- Hadalpod Baby
local s=c259727519
local ID=259727519
local SET=0x34FE
local PROMPTS=133727519

function s.initial_effect(c)
	local extend=Effect.CreateEffect(c)
	extend:SetDescription(aux.Stringid(PROMPTS,0))
	extend:SetCategory(CATEGORY_SPECIAL_SUMMON)
	extend:SetType(EFFECT_TYPE_QUICK_O)
	extend:SetCode(EVENT_FREE_CHAIN)
	extend:SetRange(LOCATION_HAND)
	extend:SetCountLimit(1,ID)
	extend:SetCost(s.extend_cost)
	extend:SetTarget(s.extend_target)
	extend:SetOperation(s.extend_operation)
	c:RegisterEffect(extend)

	local support=Effect.CreateEffect(c)
	support:SetDescription(aux.Stringid(PROMPTS,1))
	support:SetCategory(CATEGORY_SEARCH+CATEGORY_TOHAND)
	support:SetType(EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_O)
	support:SetProperty(EFFECT_FLAG_DELAY)
	support:SetCode(EVENT_SUMMON_SUCCESS)
	support:SetCountLimit(1,ID+100)
	
	support:SetTarget(s.support_target)
	support:SetOperation(s.support_operation)
	c:RegisterEffect(support)
	local special=support:Clone()
	special:SetCode(EVENT_SPSUMMON_SUCCESS)
	c:RegisterEffect(special)
	local flip=support:Clone()
	flip:SetCode(EVENT_FLIP_SUMMON_SUCCESS)
	c:RegisterEffect(flip)

	local refund=Effect.CreateEffect(c)
	refund:SetDescription(aux.Stringid(PROMPTS,2))
	refund:SetCategory(CATEGORY_TOHAND)
	refund:SetType(EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_O)
	refund:SetProperty(EFFECT_FLAG_DELAY)
	refund:SetCode(EVENT_TO_GRAVE)
	refund:SetCountLimit(1,ID+200)
	refund:SetCondition(s.refund_condition)
	refund:SetTarget(s.refund_target)
	refund:SetOperation(s.refund_operation)
	c:RegisterEffect(refund)
end

function s.extend_filter(c,tp)
	return c:IsFaceup() and c:IsType(TYPE_TRAP) and c:IsType(TYPE_CONTINUOUS) and c:IsAbleToGraveAsCost()
		and (Duel.GetLocationCount(tp,LOCATION_MZONE)>0
		or (c:IsLocation(LOCATION_MZONE) and c:IsControler(tp) and Duel.GetMZoneCount(tp,c)>0))
end

function s.extend_cost(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if chk==0 then
		return Duel.IsExistingMatchingCard(s.extend_filter,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,c,tp)
	end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
	local sent=Duel.SelectMatchingCard(tp,s.extend_filter,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,1,c,tp)
	Duel.SendtoGrave(sent,REASON_COST)
end

function s.extend_target(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if chk==0 then return c:IsCanBeSpecialSummoned(e,0,tp,false,false) end
	Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,c,1,tp,LOCATION_HAND)
end

function s.extend_operation(e,tp)
	local c=e:GetHandler()
	if c:IsRelateToEffect(e) then Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP) end
end

function s.refund_condition(e)
	local c=e:GetHandler()
	local reason=c:GetReasonEffect()
	return c:IsReason(REASON_COST) and reason and reason:IsActivated() and reason:GetHandler():IsSetCard(SET)
end

function s.refund_target(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if chk==0 then return c:IsAbleToHand() end
	Duel.SetOperationInfo(0,CATEGORY_TOHAND,c,1,tp,LOCATION_GRAVE)
end

function s.refund_operation(e)
	local c=e:GetHandler()
	if c:IsRelateToEffect(e) then Duel.SendtoHand(c,nil,REASON_EFFECT) end
end

function s.support_filter(c)
	return c:IsSetCard(SET) and c:IsAbleToHand()
end

function s.support_target(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.IsExistingMatchingCard(s.support_filter,tp,LOCATION_DECK,0,1,nil) end
end

function s.support_operation(e,tp)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
	local selected=Duel.SelectMatchingCard(tp,s.support_filter,tp,LOCATION_DECK,0,1,1,nil):GetFirst()
	if not selected then return end
	Duel.SendtoHand(selected,nil,REASON_EFFECT)
	Duel.ConfirmCards(1-tp,selected)
end
