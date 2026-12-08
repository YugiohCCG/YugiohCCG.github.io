-- All Magic Magician
local s=c259456072
local MAGIC=0x34FD
local PROMPTS=133456072

function s.initial_effect(c)
	c:EnableReviveLimit()
	aux.AddLinkProcedure(c,nil,3,4,s.distinct_names)
	c:SetUniqueOnField(1,0,s.magic_monster,LOCATION_MZONE)

	local attack_lock=Effect.CreateEffect(c)
	attack_lock:SetType(EFFECT_TYPE_FIELD)
	attack_lock:SetCode(EFFECT_CANNOT_ATTACK_ANNOUNCE)
	attack_lock:SetRange(LOCATION_MZONE)
	attack_lock:SetTargetRange(0,LOCATION_MZONE)
	c:RegisterEffect(attack_lock)

	local protect=Effect.CreateEffect(c)
	protect:SetType(EFFECT_TYPE_SINGLE)
	protect:SetProperty(EFFECT_FLAG_SINGLE_RANGE)
	protect:SetCode(EFFECT_CANNOT_BE_EFFECT_TARGET)
	protect:SetRange(LOCATION_MZONE)
	protect:SetValue(aux.tgoval)
	c:RegisterEffect(protect)

	local escape=Effect.CreateEffect(c)
	escape:SetDescription(aux.Stringid(PROMPTS,0))
	escape:SetCategory(CATEGORY_TOEXTRA+CATEGORY_POSITION+CATEGORY_DRAW+CATEGORY_TODECK)
	escape:SetType(EFFECT_TYPE_QUICK_O)
	escape:SetCode(EVENT_FREE_CHAIN)
	escape:SetRange(LOCATION_MZONE)
	escape:SetCondition(s.escape_condition)
	escape:SetTarget(s.escape_target)
	escape:SetOperation(s.escape_operation)
	c:RegisterEffect(escape)
end

function s.distinct_names(materials)
	return materials:GetClassCount(Card.GetLinkCode)==materials:GetCount()
end

function s.magic_monster(c)
	return c:IsType(TYPE_MONSTER) and c:IsSetCard(MAGIC)
end

function s.escape_condition(e,tp)
	if Duel.GetTurnPlayer()==tp then return false end
	local phase=Duel.GetCurrentPhase()
	return phase==PHASE_DRAW or phase==PHASE_STANDBY or phase==PHASE_MAIN1 or phase==PHASE_MAIN2
end

function s.escape_target(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if chk==0 then return c:IsAbleToExtra() and #s.available_options(tp)>=2 end
	Duel.SetOperationInfo(0,CATEGORY_TOEXTRA,c,1,0,0)
end

function s.position_filter(c)
	return c:IsFaceup() and c:IsCanTurnSet()
end

function s.available_options(tp)
	local options={}
	if Duel.IsPlayerCanDraw(tp,2) then options[#options+1]=1 end
	if Duel.IsExistingMatchingCard(s.position_filter,tp,0,LOCATION_MZONE,1,nil) then
		options[#options+1]=2
	end
	-- The third option creates a future permission, which does not need a current recipient.
	options[#options+1]=3
	return options
end

function s.escape_operation(e,tp)
	local c=e:GetHandler()
	if not c:IsRelateToEffect(e) then return end
	if Duel.SendtoDeck(c,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)==0 or not c:IsLocation(LOCATION_EXTRA) then return end
	local options=s.available_options(tp)
	if #options<2 then return end
	local skipped=nil
	if #options==3 then
		skipped=Duel.SelectOption(tp,aux.Stringid(PROMPTS,1),aux.Stringid(PROMPTS,2),aux.Stringid(PROMPTS,3))+1
	end
	for _,option in ipairs(options) do
		if option~=skipped then
			Duel.BreakEffect()
			if option==1 then
				s.draw_and_bottom(tp)
			elseif option==2 then
				local opponents=Duel.GetMatchingGroup(s.position_filter,tp,0,LOCATION_MZONE,nil)
				Duel.ChangePosition(opponents,POS_FACEDOWN_DEFENSE)
			else
				s.register_standby_summon(c,tp)
			end
		end
	end
end

function s.draw_and_bottom(tp)
	if Duel.Draw(tp,2,REASON_EFFECT)~=2 then return end
	Duel.ShuffleHand(tp)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TODECK)
	local selected=Duel.SelectMatchingCard(tp,Card.IsAbleToDeck,tp,LOCATION_HAND,0,1,1,nil)
	if selected:GetCount()>0 then
		Duel.BreakEffect()
		Duel.SendtoDeck(selected,nil,SEQ_DECKBOTTOM,REASON_EFFECT)
	end
end

function s.register_standby_summon(c,tp)
	local standby=Effect.CreateEffect(c)
	standby:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	standby:SetCode(EVENT_PHASE+PHASE_STANDBY)
	standby:SetCondition(function(e,p) return Duel.GetTurnPlayer()==p end)
	standby:SetOperation(s.standby_operation)
	standby:SetReset(RESET_PHASE+PHASE_STANDBY+RESET_SELF_TURN)
	Duel.RegisterEffect(standby,tp)
end

function s.summon_filter(c,e,tp)
	return c:IsCanBeSpecialSummoned(e,0,tp,false,false)
end

function s.standby_operation(e,tp)
	e:Reset()
	if Duel.GetLocationCount(tp,LOCATION_MZONE)<=0
		or not Duel.IsExistingMatchingCard(s.summon_filter,tp,LOCATION_HAND,0,1,nil,e,tp)
		or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,4)) then return end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SPSUMMON)
	local selected=Duel.SelectMatchingCard(tp,s.summon_filter,tp,LOCATION_HAND,0,1,1,nil,e,tp)
	if selected:GetCount()>0 then
		Duel.SpecialSummon(selected,0,tp,tp,false,false,POS_FACEUP)
	end
end
