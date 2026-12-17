-- Three Magic Magician
local s=c259621086
local MAGIC=0x34FD
local PROMPTS=133621086

function s.initial_effect(c)
	c:EnableReviveLimit()
	aux.AddLinkProcedure(c,nil,2,3,s.distinct_names)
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
	local options={aux.Stringid(PROMPTS,1)}
	if opponents:GetCount()>0 then
		options[#options+1]=aux.Stringid(PROMPTS,2)
	end
	options[#options+1]=aux.Stringid(PROMPTS,3)
	local selected=Duel.SelectOption(tp,table.unpack(options))+1
	if selected==1 then
		s.register_next_draw(c,tp)
	elseif selected==#options then
		s.register_next_summon_limit(c,tp)
	else
		Duel.ChangePosition(opponents,POS_FACEUP_DEFENSE)
	end
end

function s.register_next_draw(c,tp)
	local scheduled=Effect.CreateEffect(c)
	scheduled:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	scheduled:SetCode(EVENT_PREDRAW)
	scheduled:SetCondition(function(e,p) return Duel.GetTurnPlayer()==p end)
	scheduled:SetOperation(s.apply_draw_boost)
	scheduled:SetReset(RESET_PHASE+PHASE_DRAW+RESET_SELF_TURN)
	Duel.RegisterEffect(scheduled,tp)
end

function s.register_next_summon_limit(c,tp)
	local limit=Effect.CreateEffect(c)
	limit:SetType(EFFECT_TYPE_FIELD)
	limit:SetCode(EFFECT_SET_SUMMON_COUNT_LIMIT)
	limit:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
	limit:SetTargetRange(1,0)
	limit:SetValue(2)
	limit:SetCondition(function() return Duel.GetTurnPlayer()==tp end)
	limit:SetReset(RESET_PHASE+PHASE_END+RESET_SELF_TURN)
	Duel.RegisterEffect(limit,tp)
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
