-- Hadalpod Lurker
local s=c259501154
local ID=259501154
local SET=0x34FE
local PROMPTS=133501154

function s.initial_effect(c)
	local extend=Effect.CreateEffect(c)
	extend:SetDescription(aux.Stringid(PROMPTS,0))
	extend:SetCategory(CATEGORY_SPECIAL_SUMMON)
	extend:SetType(EFFECT_TYPE_IGNITION)
	
	extend:SetRange(LOCATION_HAND)
	extend:SetCountLimit(1,ID)
	extend:SetCost(s.extend_cost)
	extend:SetTarget(s.extend_target)
	extend:SetOperation(s.extend_operation)
	c:RegisterEffect(extend)

	local support=Effect.CreateEffect(c)
	support:SetDescription(aux.Stringid(PROMPTS,1))
	support:SetCategory(0)
	support:SetType(EFFECT_TYPE_IGNITION)
	support:SetRange(LOCATION_MZONE)
	support:SetCountLimit(1,ID+100)
	support:SetCost(s.support_cost)
	support:SetTarget(s.support_target)
	support:SetOperation(s.support_operation)
	c:RegisterEffect(support)
	

	local refund=Effect.CreateEffect(c)
	refund:SetDescription(aux.Stringid(PROMPTS,2))
	refund:SetCategory(CATEGORY_TODECK+CATEGORY_DRAW)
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
	return c:IsType(TYPE_TRAP) and c:IsAbleToGraveAsCost()
		and (Duel.GetLocationCount(tp,LOCATION_MZONE)>0
		or (c:IsLocation(LOCATION_MZONE) and c:IsControler(tp) and Duel.GetMZoneCount(tp,c)>0))
end

function s.extend_cost(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if chk==0 then
		return Duel.IsExistingMatchingCard(s.extend_filter,tp,LOCATION_HAND+LOCATION_ONFIELD,0,1,c,tp)
	end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
	local sent=Duel.SelectMatchingCard(tp,s.extend_filter,tp,LOCATION_HAND+LOCATION_ONFIELD,0,1,1,c,tp)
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
	if chk==0 then return c:IsAbleToDeck() and Duel.IsPlayerCanDraw(tp,1) end
	Duel.SetOperationInfo(0,CATEGORY_TODECK,c,1,tp,LOCATION_GRAVE)
	Duel.SetOperationInfo(0,CATEGORY_DRAW,nil,0,tp,1)
end

function s.refund_operation(e,tp)
	local c=e:GetHandler()
	if c:IsRelateToEffect(e) and Duel.SendtoDeck(c,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)>0
		and c:IsLocation(LOCATION_DECK) then
		Duel.BreakEffect()
		Duel.Draw(tp,1,REASON_EFFECT)
	end
end

function s.banish_filter(c)
	return c:IsSetCard(SET) and c:IsAbleToRemoveAsCost()
end

function s.support_cost(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.IsExistingMatchingCard(s.banish_filter,tp,LOCATION_GRAVE,0,1,nil) end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_REMOVE)
	local selected=Duel.SelectMatchingCard(tp,s.banish_filter,tp,LOCATION_GRAVE,0,1,1,nil)
	Duel.Remove(selected,POS_FACEUP,REASON_COST)
end

function s.support_filter(c,tp)
	return c:IsSetCard(SET) and c:IsType(TYPE_SPELL+TYPE_TRAP) and c:IsSSetable()
		and (c:IsType(TYPE_FIELD) or Duel.GetLocationCount(tp,LOCATION_SZONE)>0)
end

function s.support_target(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.IsExistingMatchingCard(s.support_filter,tp,LOCATION_DECK,0,1,nil,tp) end
end

function s.support_operation(e,tp)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
	local selected=Duel.SelectMatchingCard(tp,s.support_filter,tp,LOCATION_DECK,0,1,1,nil,tp):GetFirst()
	if not selected then return end
	Duel.SSet(tp,selected)
end
