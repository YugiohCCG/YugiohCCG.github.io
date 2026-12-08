-- Hadalpod Trench
local s=c259928087
local ID=259928087
local SET=0x34FE
local PROMPTS=133928087

function s.initial_effect(c)
	local activate=Effect.CreateEffect(c)
	activate:SetDescription(aux.Stringid(PROMPTS,0))
	activate:SetType(EFFECT_TYPE_ACTIVATE)
	activate:SetCode(EVENT_FREE_CHAIN)
	activate:SetCountLimit(1,ID+EFFECT_COUNT_CODE_OATH)
	activate:SetOperation(s.set_operation)
	c:RegisterEffect(activate)

	local recycle=Effect.CreateEffect(c)
	recycle:SetDescription(aux.Stringid(PROMPTS,2))
	recycle:SetCategory(CATEGORY_TODECK)
	recycle:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_O)
	recycle:SetProperty(EFFECT_FLAG_DELAY)
	recycle:SetCode(EVENT_TO_GRAVE)
	recycle:SetRange(LOCATION_FZONE)
	recycle:SetCountLimit(1,ID+100)
	recycle:SetCondition(s.recycle_condition)
	recycle:SetTarget(s.recycle_target)
	recycle:SetOperation(s.recycle_operation)
	c:RegisterEffect(recycle)
end

function s.set_filter(c)
	return c:IsSetCard(SET) and c:IsType(TYPE_TRAP) and c:IsType(TYPE_CONTINUOUS) and c:IsSSetable()
end

function s.set_operation(e,tp)
	local c=e:GetHandler()
	if not c:IsRelateToEffect(e) or Duel.GetLocationCount(tp,LOCATION_SZONE)<=0
		or not Duel.IsExistingMatchingCard(s.set_filter,tp,LOCATION_DECK,0,1,nil)
		or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1)) then return end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
	local tc=Duel.SelectMatchingCard(tp,s.set_filter,tp,LOCATION_DECK,0,1,1,nil):GetFirst()
	if not tc or Duel.SSet(tp,tc)==0 then return end
	local permission=Effect.CreateEffect(c)
	permission:SetType(EFFECT_TYPE_SINGLE)
	permission:SetCode(EFFECT_TRAP_ACT_IN_SET_TURN)
	permission:SetProperty(EFFECT_FLAG_SET_AVAILABLE)
	permission:SetReset(RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END)
	tc:RegisterEffect(permission)
end

function s.paid_for_hadalpod(c)
	local reason=c:GetReasonEffect()
	return c:IsReason(REASON_COST) and reason and reason:IsActivated()
		and reason:GetHandler():IsSetCard(SET)
end

function s.recycle_condition(e,tp,eg)
	return eg:IsExists(s.paid_for_hadalpod,1,nil)
end

function s.recycle_candidates(tp)
	local filter=aux.NecroValleyFilter(Card.IsAbleToDeck)
	return Duel.GetMatchingGroup(filter,tp,LOCATION_GRAVE,0,nil),
		Duel.GetMatchingGroup(filter,tp,0,LOCATION_GRAVE,nil)
end

function s.recycle_target(e,tp,eg,ep,ev,re,r,rp,chk)
	local own,opposing=s.recycle_candidates(tp)
	if chk==0 then return own:GetCount()>0 and opposing:GetCount()>0 end
	Duel.SetOperationInfo(0,CATEGORY_TODECK,nil,2,PLAYER_ALL,LOCATION_GRAVE)
end

function s.recycle_operation(e,tp)
	if not e:GetHandler():IsRelateToEffect(e) then return end
	local own,opposing=s.recycle_candidates(tp)
	if own:GetCount()==0 or opposing:GetCount()==0 then return end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TODECK)
	local cards=own:Select(tp,1,1,nil)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TODECK)
	cards:Merge(opposing:Select(tp,1,1,nil))
	Duel.SendtoDeck(cards,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)
end
