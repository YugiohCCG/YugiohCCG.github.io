-- Astral Magic Gazer
local s=c259153380
local ID=259153380
local MAGIC=0x34FD
local PROMPTS=133153380
local INFINITE_MAGIC=259536370

function s.initial_effect(c)
	c:EnableReviveLimit()
	aux.AddLinkProcedure(c,s.link_material,1,1)

	local link_limit=Effect.CreateEffect(c)
	link_limit:SetType(EFFECT_TYPE_SINGLE+EFFECT_TYPE_CONTINUOUS)
	link_limit:SetProperty(EFFECT_FLAG_CANNOT_DISABLE)
	link_limit:SetCode(EVENT_SPSUMMON_SUCCESS)
	link_limit:SetCondition(function(e) return e:GetHandler():IsSummonType(SUMMON_TYPE_LINK) end)
	link_limit:SetOperation(s.register_link_limit)
	c:RegisterEffect(link_limit)

	local search=Effect.CreateEffect(c)
	search:SetDescription(aux.Stringid(PROMPTS,0))
	search:SetCategory(CATEGORY_TOHAND+CATEGORY_SEARCH)
	search:SetType(EFFECT_TYPE_IGNITION)
	search:SetRange(LOCATION_MZONE)
	search:SetTarget(s.search_target)
	search:SetOperation(s.search_operation)
	c:RegisterEffect(search)
	local on_summon=search:Clone()
	on_summon:SetType(EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_O)
	on_summon:SetCode(EVENT_SPSUMMON_SUCCESS)
	on_summon:SetProperty(EFFECT_FLAG_DELAY)
	c:RegisterEffect(on_summon)

	local ignore_battle=Effect.CreateEffect(c)
	ignore_battle:SetType(EFFECT_TYPE_SINGLE)
	ignore_battle:SetProperty(EFFECT_FLAG_SINGLE_RANGE)
	ignore_battle:SetCode(EFFECT_IGNORE_BATTLE_TARGET)
	ignore_battle:SetRange(LOCATION_MZONE)
	ignore_battle:SetValue(1)
	c:RegisterEffect(ignore_battle)

	local revive=Effect.CreateEffect(c)
	revive:SetDescription(aux.Stringid(PROMPTS,2))
	revive:SetCategory(CATEGORY_SPECIAL_SUMMON)
	revive:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_O)
	revive:SetProperty(EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL+EFFECT_FLAG_DELAY)
	revive:SetCode(EVENT_LEAVE_FIELD)
	revive:SetRange(LOCATION_GRAVE)
	revive:SetCondition(s.revive_condition)
	revive:SetTarget(s.revive_target)
	revive:SetOperation(s.revive_operation)
	c:RegisterEffect(revive)
end

function s.link_material(c)
	return c:IsLevelAbove(1) and c:IsLinkSetCard(MAGIC)
end

function s.register_link_limit(e,tp)
	local limit=Effect.CreateEffect(e:GetHandler())
	limit:SetType(EFFECT_TYPE_FIELD)
	limit:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
	limit:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON)
	limit:SetTargetRange(1,0)
	limit:SetReset(RESET_PHASE+PHASE_END)
	limit:SetTarget(s.limit_target)
	Duel.RegisterEffect(limit,tp)
end

function s.limit_target(e,c,sump,sumtype)
	return c:IsCode(ID) and sumtype&SUMMON_TYPE_LINK==SUMMON_TYPE_LINK
end

function s.search_filter(c,tp)
	-- Infinite Magic is currently the only Spell/Trap whose name or text lists Magic.
	return c:IsCode(INFINITE_MAGIC) and (c:IsAbleToHand() or
		(Duel.GetLocationCount(tp,LOCATION_SZONE)>0 and c:IsSSetable()))
end

function s.search_target(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.IsExistingMatchingCard(s.search_filter,tp,LOCATION_DECK+LOCATION_GRAVE,0,1,nil,tp) end
end

function s.search_operation(e,tp)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SELECT)
	local selected=Duel.SelectMatchingCard(tp,s.search_filter,tp,LOCATION_DECK+LOCATION_GRAVE,0,1,1,nil,tp):GetFirst()
	if not selected then return end
	local can_add=selected:IsAbleToHand()
	local can_set=Duel.GetLocationCount(tp,LOCATION_SZONE)>0 and selected:IsSSetable()
	if can_set and (not can_add or Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1))) then
		Duel.SSet(tp,selected)
	elseif can_add and Duel.SendtoHand(selected,nil,REASON_EFFECT)>0 then
		Duel.ConfirmCards(1-tp,selected)
	end
end

function s.departed_monster(c,tp,rp)
	return c:IsPreviousPosition(POS_FACEUP) and c:IsPreviousLocation(LOCATION_MZONE)
		and c:IsPreviousControler(tp) and c:IsPreviousSetCard(MAGIC)
		and (c:IsReason(REASON_BATTLE) or (rp==1-tp and c:IsReason(REASON_EFFECT)))
end

function s.revive_condition(e,tp,eg,ep,ev,re,r,rp)
	return not eg:IsContains(e:GetHandler()) and eg:IsExists(s.departed_monster,1,nil,tp,rp)
end

function s.revive_target(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if chk==0 then return Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and c:IsCanBeSpecialSummoned(e,0,tp,false,false) end
	Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,c,1,0,0)
end

function s.revive_operation(e,tp)
	local c=e:GetHandler()
	if c:IsRelateToEffect(e) then
		Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP)
	end
end
