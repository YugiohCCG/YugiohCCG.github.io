-- Infinite Magic
local s=c259536370
local ID=259536370
local MAGIC=0x34FD
local PROMPTS=133536370

function s.initial_effect(c)
	c:SetUniqueOnField(1,0,ID,LOCATION_SZONE)
	local activate=Effect.CreateEffect(c)
	activate:SetDescription(aux.Stringid(PROMPTS,0))
	activate:SetType(EFFECT_TYPE_ACTIVATE)
	activate:SetCode(EVENT_FREE_CHAIN)
	activate:SetOperation(s.activate_operation)
	c:RegisterEffect(activate)

	local summon=Effect.CreateEffect(c)
	summon:SetDescription(aux.Stringid(PROMPTS,2))
	summon:SetCategory(CATEGORY_SPECIAL_SUMMON)
	summon:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_O)
	summon:SetCode(EVENT_LEAVE_FIELD)
	summon:SetProperty(EFFECT_FLAG_DELAY)
	summon:SetRange(LOCATION_SZONE)
	summon:SetCondition(s.return_condition)
	summon:SetTarget(s.summon_target)
	summon:SetOperation(s.summon_operation)
	c:RegisterEffect(summon)
end

function s.activate_operation(e,tp)
	if not Duel.IsPlayerCanDraw(tp,1) or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1)) then return end
	if Duel.Draw(tp,1,REASON_EFFECT)~=1 then return end
	Duel.ShuffleHand(tp)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TODECK)
	local selected=Duel.SelectMatchingCard(tp,Card.IsAbleToDeck,tp,LOCATION_HAND,0,1,1,nil)
	if selected:GetCount()>0 then
		Duel.BreakEffect()
		Duel.SendtoDeck(selected,nil,SEQ_DECKBOTTOM,REASON_EFFECT)
	end
end

function s.returned_by_own_effect(c,eg,re,tp)
	return c and eg:IsContains(c) and c:IsLocation(LOCATION_EXTRA)
		and c:IsPreviousLocation(LOCATION_MZONE) and c:IsPreviousControler(tp)
		and c:IsPreviousSetCard(MAGIC) and c:IsReason(REASON_EFFECT)
		and c:GetReasonEffect()==re
end

function s.return_condition(e,tp,eg,ep,ev,re)
	return re~=nil and s.returned_by_own_effect(re:GetHandler(),eg,re,tp)
end

function s.rating(c,previous)
	if c:IsType(TYPE_LINK) then return c:GetLink() end
	if previous then return c:GetPreviousLevelOnField() end
	return c:GetLevel()
end

function s.summon_filter(c,e,tp,maximum)
	local rating=s.rating(c,false)
	if not c:IsType(TYPE_MONSTER) or not c:IsSetCard(MAGIC) or rating<=0 or rating>=maximum
		or not c:IsCanBeSpecialSummoned(e,0,tp,false,false) then return false end
	if c:IsLocation(LOCATION_EXTRA) then return Duel.GetLocationCountFromEx(tp,tp,nil,c)>0 end
	return Duel.GetLocationCount(tp,LOCATION_MZONE)>0
end

function s.summon_target(e,tp,eg,ep,ev,re,r,rp,chk)
	local maximum=s.rating(re:GetHandler(),true)
	if chk==0 then return Duel.IsExistingMatchingCard(s.summon_filter,tp,LOCATION_GRAVE+LOCATION_EXTRA,0,1,nil,e,tp,maximum) end
	e:SetLabel(maximum)
	Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,nil,1,tp,LOCATION_GRAVE+LOCATION_EXTRA)
end

function s.summon_operation(e,tp)
	local c=e:GetHandler()
	if not c:IsRelateToEffect(e) or not c:IsFaceup() then return end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SPSUMMON)
	local selected=Duel.SelectMatchingCard(tp,s.summon_filter,tp,LOCATION_GRAVE+LOCATION_EXTRA,0,1,1,nil,e,tp,e:GetLabel()):GetFirst()
	if not selected or not Duel.SpecialSummonStep(selected,0,tp,tp,false,false,POS_FACEUP) then return end
	local redirect=Effect.CreateEffect(c)
	redirect:SetType(EFFECT_TYPE_SINGLE)
	redirect:SetCode(EFFECT_LEAVE_FIELD_REDIRECT)
	redirect:SetProperty(EFFECT_FLAG_CANNOT_DISABLE)
	redirect:SetValue(LOCATION_DECK)
	redirect:SetReset(RESET_EVENT+RESETS_REDIRECT)
	selected:RegisterEffect(redirect)
	local lock=Effect.CreateEffect(c)
	lock:SetType(EFFECT_TYPE_SINGLE)
	lock:SetCode(EFFECT_CANNOT_TRIGGER)
	lock:SetReset(RESET_EVENT+RESETS_STANDARD)
	selected:RegisterEffect(lock)
	Duel.SpecialSummonComplete()

	if not c:IsRelateToEffect(e) or not c:IsCanTurnSet() then return end
	c:CancelToGrave()
	if Duel.ChangePosition(c,POS_FACEDOWN)>0 then
		Duel.RaiseEvent(c,EVENT_SSET,e,REASON_EFFECT,tp,tp,0)
	end
end
