-- Two Magic Magician
local s=c259829437
local MAGIC=0x34FD
local PROMPTS=133829437

function s.initial_effect(c)
	c:EnableReviveLimit()
	aux.AddLinkProcedure(c,nil,2,2,s.distinct_names)
	c:SetUniqueOnField(1,0,s.magic_monster,LOCATION_MZONE)

	local attack_lock=Effect.CreateEffect(c)
	attack_lock:SetType(EFFECT_TYPE_FIELD)
	attack_lock:SetCode(EFFECT_CANNOT_ATTACK_ANNOUNCE)
	attack_lock:SetRange(LOCATION_MZONE)
	attack_lock:SetTargetRange(0,LOCATION_MZONE)
	c:RegisterEffect(attack_lock)

	local escape=Effect.CreateEffect(c)
	escape:SetDescription(aux.Stringid(PROMPTS,0))
	escape:SetCategory(CATEGORY_TOEXTRA+CATEGORY_POSITION)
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
	if chk==0 then return c:IsAbleToExtra() end
	Duel.SetOperationInfo(0,CATEGORY_TOEXTRA,c,1,0,0)
end

function s.position_filter(c)
	return c:IsPosition(POS_FACEUP_ATTACK) and c:IsCanChangePosition()
end

function s.escape_operation(e,tp)
	local c=e:GetHandler()
	if c:IsRelateToEffect(e) then
		Duel.SendtoDeck(c,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)
	end
	-- "Also" makes the chosen effect independent of the return.
	local opponents=Duel.GetMatchingGroup(s.position_filter,tp,0,LOCATION_MZONE,nil)
	if opponents:GetCount()>0 and Duel.SelectOption(tp,aux.Stringid(PROMPTS,1),aux.Stringid(PROMPTS,2))==1 then
		Duel.ChangePosition(opponents,POS_FACEUP_DEFENSE)
		return
	end
	s.register_next_draw(c,tp)
end

function s.register_next_draw(c,tp)
	local scheduled=Effect.CreateEffect(c)
	scheduled:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	scheduled:SetCode(EVENT_PREDRAW)
	scheduled:SetCondition(function(e,p) return Duel.GetTurnPlayer()==p end)
	scheduled:SetOperation(s.apply_draw_boost)
	scheduled:SetReset(RESET_PHASE+PHASE_DRAW+RESET_SELF_TURN)
	Duel.RegisterEffect(scheduled,tp)

	local bottom=Effect.CreateEffect(c)
	bottom:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	bottom:SetCode(EVENT_DRAW)
	bottom:SetCondition(s.normal_draw)
	bottom:SetOperation(s.bottom_operation)
	bottom:SetReset(RESET_PHASE+PHASE_DRAW+RESET_SELF_TURN)
	Duel.RegisterEffect(bottom,tp)
end

function s.normal_draw(e,tp,eg,ep,ev,re,r)
	return ep==tp and Duel.GetCurrentPhase()==PHASE_DRAW and r&REASON_RULE==REASON_RULE
end

function s.bottom_operation(e,tp)
	e:Reset()
	if not Duel.IsExistingMatchingCard(Card.IsAbleToDeck,tp,LOCATION_HAND,0,1,nil) then return end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TODECK)
	local selected=Duel.SelectMatchingCard(tp,Card.IsAbleToDeck,tp,LOCATION_HAND,0,1,1,nil)
	Duel.SendtoDeck(selected,nil,SEQ_DECKBOTTOM,REASON_EFFECT)
end


function s.apply_draw_boost(e,tp)
	e:Reset()
	local normal=Duel.GetDrawCount(tp)
	if normal<=0 then return end
	local draw=Effect.CreateEffect(e:GetHandler())
	draw:SetType(EFFECT_TYPE_FIELD)
	draw:SetCode(EFFECT_DRAW_COUNT)
	draw:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
	draw:SetTargetRange(1,0)
	draw:SetValue(normal+1)
	draw:SetReset(RESET_PHASE+PHASE_DRAW+RESET_SELF_TURN)
	Duel.RegisterEffect(draw,tp)
end
