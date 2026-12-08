-- One Magic Magician
local s=c259329195
local id=259329195
local PROMPTS=133329195

function s.initial_effect(c)
	local procedure=Effect.CreateEffect(c)
	procedure:SetDescription(aux.Stringid(PROMPTS,0))
	procedure:SetType(EFFECT_TYPE_FIELD)
	procedure:SetCode(EFFECT_SPSUMMON_PROC)
	procedure:SetRange(LOCATION_HAND)
	procedure:SetCountLimit(1,id+EFFECT_COUNT_CODE_OATH)
	procedure:SetProperty(EFFECT_FLAG_UNCOPYABLE)
	procedure:SetCondition(s.summon_condition)
	procedure:SetTarget(s.summon_target)
	procedure:SetOperation(s.summon_operation)
	c:RegisterEffect(procedure)

	local attack_lock=Effect.CreateEffect(c)
	attack_lock:SetType(EFFECT_TYPE_FIELD)
	attack_lock:SetCode(EFFECT_CANNOT_ATTACK_ANNOUNCE)
	attack_lock:SetRange(LOCATION_MZONE)
	attack_lock:SetTargetRange(0,LOCATION_MZONE)
	c:RegisterEffect(attack_lock)

	local escape=Effect.CreateEffect(c)
	escape:SetDescription(aux.Stringid(PROMPTS,1))
	escape:SetCategory(CATEGORY_TOHAND)
	escape:SetCountLimit(1,id)
	escape:SetType(EFFECT_TYPE_QUICK_O)
	escape:SetCode(EVENT_FREE_CHAIN)
	escape:SetRange(LOCATION_MZONE)
	escape:SetCondition(s.escape_condition)
	escape:SetTarget(s.escape_target)
	escape:SetOperation(s.escape_operation)
	c:RegisterEffect(escape)
end

function s.material_filter(c,tp)
	return c:IsType(TYPE_MONSTER) and c:IsAbleToGraveAsCost() and Duel.GetMZoneCount(tp,c)>0
end

function s.summon_condition(e,c)
	if c==nil then return true end
	local tp=c:GetControler()
	return Duel.IsExistingMatchingCard(s.material_filter,tp,LOCATION_MZONE,0,1,nil,tp)
end

function s.summon_target(e,tp,eg,ep,ev,re,r,rp,chk,c)
	local materials=Duel.GetMatchingGroup(s.material_filter,tp,LOCATION_MZONE,0,nil,tp)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
	local selected=materials:SelectUnselect(nil,tp,false,true,1,1)
	if not selected then return false end
	e:SetLabelObject(selected)
	return true
end

function s.summon_operation(e,tp)
	Duel.SendtoGrave(e:GetLabelObject(),REASON_SPSUMMON)
end

function s.escape_condition(e,tp)
	if Duel.GetTurnPlayer()==tp then return false end
	local phase=Duel.GetCurrentPhase()
	return phase==PHASE_DRAW or phase==PHASE_STANDBY or phase==PHASE_MAIN1 or phase==PHASE_MAIN2
end

function s.escape_target(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if chk==0 then return c:IsAbleToHand() end
	Duel.SetOperationInfo(0,CATEGORY_TOHAND,c,1,0,0)
end

function s.escape_operation(e,tp)
	local c=e:GetHandler()
	if c:IsRelateToEffect(e) then
		Duel.SendtoHand(c,nil,REASON_EFFECT)
	end
	-- "Also" makes the scheduled draw independent of the return.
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
